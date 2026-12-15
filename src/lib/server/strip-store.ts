import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

import { stripFileName } from "@/lib/download";
import {
  cloudinaryAssetExists,
  cloudinaryDestroy,
  cloudinaryFetchAsset,
  cloudinaryListExpired,
  isCloudinaryEnabled,
} from "@/lib/server/cloudinary";
import {
  expiresAtFromStripId,
  MAX_STRIP_BYTES,
  newStripId,
  STRIP_TTL_MS,
} from "@/lib/strip-id";

export type StripMeta = {
  id: string;
  filename: string;
  createdAt: number;
  expiresAt: number;
};

/** Isi strip: buffer (SQLite) atau stream (Cloudinary). */
export type StripBody = Uint8Array | ReadableStream<Uint8Array>;

export type StripAsset = {
  meta: StripMeta;
  body: StripBody;
  /** `image/png` atau `image/jpeg` (mode Cloudinary mengompres bila perlu). */
  contentType: string;
};

export type StorageMode = "cloudinary" | "local";

const DATA_DIR = process.env.PHOTOBOOTH_DATA_DIR ?? join(process.cwd(), "data");
const DB_FILE = join(DATA_DIR, "photobooth.db");

/**
 * Dua mode penyimpanan:
 * - `cloudinary` → dipakai otomatis di Vercel (tidak ada disk permanen).
 * - `local`      → SQLite di `data/photobooth.db`, dipakai saat booth di laptop.
 *
 * `PHOTOBOOTH_STORAGE` menimpa pilihan otomatis supaya mode Cloudinary bisa
 * dicoba di laptop tanpa harus deploy.
 */
export function storageMode(): StorageMode {
  const forced = process.env.PHOTOBOOTH_STORAGE?.trim().toLowerCase();
  if (forced === "cloudinary" || forced === "local") return forced;

  const onVercel = Boolean(process.env.VERCEL);
  return onVercel && isCloudinaryEnabled() ? "cloudinary" : "local";
}

export function isCloudMode(): boolean {
  return storageMode() === "cloudinary";
}

/**
 * Vercel tanpa Cloudinary: tidak ada disk permanen, jadi fitur share
 * dianggap kosong (bukan error 500 saat `mkdirSync` gagal).
 */
export function storageOffline(): boolean {
  return Boolean(process.env.VERCEL) && storageMode() === "local";
}

function metaFromId(id: string, expiresAt: number): StripMeta {
  const createdAt = expiresAt - STRIP_TTL_MS;
  return {
    id,
    filename: stripFileName(new Date(createdAt)),
    createdAt,
    expiresAt,
  };
}

// ---------------------------------------------------------------- SQLite lokal

/**
 * Satu koneksi per proses, disimpan di globalThis supaya HMR `next dev` tidak
 * membuka file database berkali-kali. `node:sqlite` diimpor dinamis agar build
 * Vercel (mode Cloudinary) tidak menyentuhnya.
 */
const globalStore = globalThis as typeof globalThis & {
  __photoboothStore?: { db: DatabaseSync };
};

async function local(): Promise<DatabaseSync> {
  const cached = globalStore.__photoboothStore;
  if (cached) return cached.db;

  const { DatabaseSync: Sqlite } = await import("node:sqlite");
  mkdirSync(DATA_DIR, { recursive: true });
  const db = new Sqlite(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS strips (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      png BLOB NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS strips_expires_at ON strips (expires_at);
  `);
  // Buang sisa strip dari sesi sebelumnya yang sudah lewat 24 jam.
  db.prepare("DELETE FROM strips WHERE expires_at <= ?").run(Date.now());

  globalStore.__photoboothStore = { db };
  return db;
}

// ------------------------------------------------------------------- operasi

/** Simpan PNG di disk lokal. Mode Cloudinary memakai unggah langsung dari browser. */
export async function createStrip(
  png: Uint8Array,
  now = Date.now(),
): Promise<StripMeta> {
  const meta = metaFromId(newStripId(now + STRIP_TTL_MS), now + STRIP_TTL_MS);
  const db = await local();
  await purgeExpired(now);
  db.prepare(
    `INSERT INTO strips (id, filename, png, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(meta.id, meta.filename, png, meta.createdAt, meta.expiresAt);

  return meta;
}

export async function getStripMeta(id: string): Promise<StripMeta | null> {
  const expiresAt = expiresAtFromStripId(id);
  if (expiresAt === null) return null;
  if (storageOffline()) return null;

  if (isCloudMode()) {
    // Masa berlaku sudah tertanam di id, jadi tidak butuh database.
    if (expiresAt <= Date.now()) {
      await deleteStrip(id);
      return null;
    }
    if (!(await cloudinaryAssetExists(id))) return null;
    return metaFromId(id, expiresAt);
  }

  const db = await local();
  const row = db
    .prepare(
      "SELECT filename, created_at, expires_at FROM strips WHERE id = ?",
    )
    .get(id) as
    | { filename: string; created_at: number; expires_at: number }
    | undefined;

  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    await deleteStrip(id);
    return null;
  }

  return {
    id,
    filename: row.filename,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/** Metadata + isi strip untuk endpoint gambar. */
export async function openStrip(id: string): Promise<StripAsset | null> {
  const meta = await getStripMeta(id);
  if (!meta) return null;

  if (isCloudMode()) {
    const asset = await cloudinaryFetchAsset(id);
    return asset
      ? { meta, body: asset.stream, contentType: asset.contentType }
      : null;
  }

  const db = await local();
  const row = db.prepare("SELECT png FROM strips WHERE id = ?").get(id) as
    | { png: Uint8Array }
    | undefined;
  if (!row) return null;

  // Salin ke Uint8Array dengan ArrayBuffer biasa agar valid sebagai body Response.
  return { meta, body: new Uint8Array(row.png), contentType: "image/png" };
}

export async function deleteStrip(id: string): Promise<void> {
  if (expiresAtFromStripId(id) === null) return;

  if (isCloudMode()) {
    await cloudinaryDestroy(id);
    return;
  }

  const db = await local();
  db.prepare("DELETE FROM strips WHERE id = ?").run(id);
}

/** Hapus strip yang sudah lewat 24 jam. Dipanggil tiap ada tulis/baca. */
export async function purgeExpired(now = Date.now()): Promise<number> {
  if (storageOffline()) return 0;

  if (isCloudMode()) {
    const expired = await cloudinaryListExpired((id) => {
      const expiresAt = expiresAtFromStripId(id);
      return expiresAt !== null && expiresAt <= now;
    });

    for (const id of expired) await cloudinaryDestroy(id);
    return expired.length;
  }

  const db = await local();
  const result = db
    .prepare("DELETE FROM strips WHERE expires_at <= ?")
    .run(now);
  return Number(result.changes);
}

export { MAX_STRIP_BYTES, STRIP_TTL_MS };
