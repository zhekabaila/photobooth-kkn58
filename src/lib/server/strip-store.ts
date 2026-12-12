import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

/** Strip dibagikan selama 24 jam, lalu dihapus saat ada permintaan berikutnya. */
export const STRIP_TTL_MS = 24 * 60 * 60 * 1000;
/** Satu PNG 2000×6000 biasanya 3–8 MB; 24 MB masih aman untuk satu strip. */
export const MAX_STRIP_BYTES = 24 * 1024 * 1024;

const DATA_DIR = process.env.PHOTOBOOTH_DATA_DIR ?? join(process.cwd(), "data");
const DB_FILE = join(DATA_DIR, "photobooth.db");
const ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;

export type StripMeta = {
  id: string;
  filename: string;
  createdAt: number;
  expiresAt: number;
};

type Store = { db: DatabaseSync };

/**
 * Satu koneksi per proses. Disimpan di globalThis supaya HMR `next dev`
 * tidak membuka file database berkali-kali.
 */
const globalStore = globalThis as typeof globalThis & {
  __photoboothStore?: Store;
};

function open(): DatabaseSync {
  const cached = globalStore.__photoboothStore;
  if (cached) return cached.db;

  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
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

  globalStore.__photoboothStore = { db };
  return db;
}

function isId(value: string): boolean {
  return ID_PATTERN.test(value);
}

/** Buang strip yang sudah lewat 24 jam. Dipanggil tiap ada tulis/baca. */
export function purgeExpired(now = Date.now()): number {
  const result = open()
    .prepare("DELETE FROM strips WHERE expires_at <= ?")
    .run(now);
  return Number(result.changes);
}

/** Simpan PNG, kembalikan id pendek untuk link `/s/<id>`. */
export function createStrip(
  png: Uint8Array,
  filename: string,
  now = Date.now(),
): StripMeta {
  purgeExpired(now);

  const id = randomBytes(9).toString("base64url");
  const expiresAt = now + STRIP_TTL_MS;

  open()
    .prepare(
      `INSERT INTO strips (id, filename, png, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(id, filename, png, now, expiresAt);

  return { id, filename, createdAt: now, expiresAt };
}

/** Metadata saja, tanpa memuat gambar. */
export function getStripMeta(id: string): StripMeta | null {
  if (!isId(id)) return null;

  const row = open()
    .prepare(
      "SELECT id, filename, created_at, expires_at FROM strips WHERE id = ?",
    )
    .get(id) as
    | {
        id: string;
        filename: string;
        created_at: number;
        expires_at: number;
      }
    | undefined;

  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    deleteStrip(id);
    return null;
  }

  return {
    id: row.id,
    filename: row.filename,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/** Metadata + isi PNG. */
export function readStrip(
  id: string,
): (StripMeta & { png: Uint8Array }) | null {
  const meta = getStripMeta(id);
  if (!meta) return null;

  const row = open()
    .prepare("SELECT png FROM strips WHERE id = ?")
    .get(id) as { png: Uint8Array } | undefined;
  if (!row) return null;

  return { ...meta, png: row.png };
}

export function deleteStrip(id: string): void {
  if (!isId(id)) return;
  open().prepare("DELETE FROM strips WHERE id = ?").run(id);
}
