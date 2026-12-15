/**
 * Aturan id strip, dipakai klien dan server.
 * Tanpa import Node supaya aman di browser.
 */

/** Link aktif 24 jam. */
export const STRIP_TTL_MS = 24 * 60 * 60 * 1000;
/** Satu PNG 2000×6000 biasanya 3–8 MB; 24 MB masih aman untuk satu strip. */
export const MAX_STRIP_BYTES = 24 * 1024 * 1024;

/** Cloudinary free plan menolak file > 10 MiB ("File size too large"). */
export const CLOUDINARY_MAX_BYTES = 10 * 1024 * 1024;
/**
 * Target unggah di bawah batas Cloudinary, ada margin 512 KB. Klien mengompres
 * strip (JPEG, lalu perkecil resolusi) sampai ukurannya di bawah angka ini.
 */
export const CLOUDINARY_UPLOAD_LIMIT = CLOUDINARY_MAX_BYTES - 512 * 1024;

const ID_PATTERN = /^[a-z0-9]{6,12}-[A-Za-z0-9_-]{8,24}$/;

function randomToken(bytes = 9): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return btoa(String.fromCharCode(...buffer))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * id = `<kedaluwarsa base36>-<acak>`. Waktu kedaluwarsa ikut di dalam id,
 * jadi umur link bisa dicek tanpa menyimpan metadata tambahan.
 */
export function newStripId(expiresAt: number): string {
  return `${Math.floor(expiresAt).toString(36)}-${randomToken()}`;
}

export function isStripId(value: string): boolean {
  return ID_PATTERN.test(value);
}

export function expiresAtFromStripId(id: string): number | null {
  if (!isStripId(id)) return null;
  const head = id.split("-")[0];
  const value = Number.parseInt(head, 36);
  return Number.isFinite(value) && value > 0 ? value : null;
}
