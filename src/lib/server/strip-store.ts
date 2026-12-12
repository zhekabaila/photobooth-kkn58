import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

import { stripFileName } from "@/lib/download";
import {
  expiresAtFromStripId,
  MAX_STRIP_BYTES,
  newStripId,
  STRIP_TTL_MS,
  stripPathname,
} from "@/lib/strip-id";

export type StripMeta = {
  id: string;
  filename: string;
  createdAt: number;
  expiresAt: number;
};

/** Isi strip: buffer (SQLite) atau stream (Vercel Blob). */
export type StripBody = Uint8Array | ReadableStream<Uint8Array>;

const DATA_DIR = process.env.PHOTOBOOTH_DATA_DIR ?? join(process.cwd(), "data");
const DB_FILE = join(DATA_DIR, "photobooth.db");

/**
 * Dua mode penyimpanan:
 * - `blob`  → Vercel Blob, dipakai kalau `BLOB_READ_WRITE_TOKEN` tersedia
 *             (serverless tidak punya disk permanen).
 * - `local` → SQLite di `data/photobooth.db`, dipakai saat booth jalan di laptop.
 */
export function isBlobMode(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/**
 * Deploy Vercel tanpa Blob: tidak ada disk permanen, jadi fitur share
 * dianggap kosong (bukan error 500 saat `mkdirSync` gagal).
 */
export function storageOffline(): boolean {
  return !isBlobMode() && Boolean(process.env.VERCEL);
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
 * tanpa backend Blob (mis. Vercel) tidak menyentuhnya.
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

/** Simpan PNG di disk lokal. Mode Blob memakai unggah langsung dari browser. */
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

  if (isBlobMode()) {
    const { head } = await import("@vercel/blob");
    try {
      await head(stripPathname(id));
    } catch {
      return null;
    }
    if (expiresAt <= Date.now()) {
      await deleteStrip(id);
      return null;
    }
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
export async function openStrip(
  id: string,
): Promise<{ meta: StripMeta; body: StripBody } | null> {
  const meta = await getStripMeta(id);
  if (!meta) return null;

  if (isBlobMode()) {
    const { get } = await import("@vercel/blob");
    const result = await get(stripPathname(id), { access: "public" });
    if (!result || result.statusCode !== 200) return null;
    return { meta, body: result.stream };
  }

  const db = await local();
  const row = db.prepare("SELECT png FROM strips WHERE id = ?").get(id) as
    | { png: Uint8Array }
    | undefined;
  if (!row) return null;

  // Salin ke Uint8Array dengan ArrayBuffer biasa agar valid sebagai body Response.
  return { meta, body: new Uint8Array(row.png) };
}

export async function deleteStrip(id: string): Promise<void> {
  if (expiresAtFromStripId(id) === null) return;

  if (isBlobMode()) {
    const { del } = await import("@vercel/blob");
    await del(stripPathname(id)).catch(() => {});
    return;
  }

  const db = await local();
  db.prepare("DELETE FROM strips WHERE id = ?").run(id);
}

/** Hapus strip yang sudah lewat 24 jam. Dipanggil tiap ada tulis/baca. */
export async function purgeExpired(now = Date.now()): Promise<number> {
  if (storageOffline()) return 0;

  if (isBlobMode()) {
    const { del, list } = await import("@vercel/blob");
    const expired: string[] = [];

    try {
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: "strips/", limit: 1000, cursor });
        for (const blob of page.blobs) {
          const id = blob.pathname.replace(/^strips\//, "").replace(/\.png$/, "");
          const expiresAt = expiresAtFromStripId(id);
          if (expiresAt !== null && expiresAt <= now) expired.push(blob.pathname);
        }
        cursor = page.cursor;
        if (!page.hasMore) break;
      } while (cursor);

      if (expired.length > 0) await del(expired);
    } catch {
      // pembersihan bersifat best effort; link kedaluwarsa tetap 404
    }

    return expired.length;
  }

  const db = await local();
  const result = db
    .prepare("DELETE FROM strips WHERE expires_at <= ?")
    .run(now);
  return Number(result.changes);
}

export { MAX_STRIP_BYTES, STRIP_TTL_MS };
