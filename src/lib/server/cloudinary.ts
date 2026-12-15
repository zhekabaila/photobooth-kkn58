import { createHash } from "node:crypto";

/**
 * Cloudinary dipakai saat aplikasi jalan di Vercel (tanpa disk permanen).
 * Kredensial dibaca dari `CLOUDINARY_URL` (`cloudinary://key:secret@cloud`),
 * folder dari `CLOUDINARY_FOLDER`. Tidak ada SDK: cukup REST + `node:crypto`.
 */

const API_HOST = "https://api.cloudinary.com/v1_1";
const DELIVERY_HOST = "https://res.cloudinary.com";
const DEFAULT_FOLDER = "photobooth";

type Credentials = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

function credentials(): Credentials | null {
  const raw = process.env.CLOUDINARY_URL;
  if (!raw) return null;

  try {
    const url = new URL(raw.trim());
    const cloudName = url.hostname;
    const apiKey = decodeURIComponent(url.username);
    const apiSecret = decodeURIComponent(url.password);
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

export function isCloudinaryEnabled(): boolean {
  return credentials() !== null;
}

export function cloudinaryFolder(): string {
  const folder = process.env.CLOUDINARY_FOLDER?.trim();
  return folder && folder.length > 0 ? folder : DEFAULT_FOLDER;
}

/** public_id lengkap di Cloudinary: `<folder>/<id>`. */
export function cloudinaryPublicId(id: string): string {
  return `${cloudinaryFolder()}/${id}`;
}

/**
 * URL baca gambar (tanpa versi dan tanpa ekstensi, jadi stabil untuk PNG
 * maupun JPEG). Cloudinary menentukan format dari isi aset.
 */
export function cloudinaryAssetUrl(id: string): string | null {
  const found = credentials();
  if (!found) return null;

  const path = cloudinaryPublicId(id)
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");

  return `${DELIVERY_HOST}/${found.cloudName}/image/upload/${path}`;
}

function sign(
  params: Record<string, string | number>,
  secret: string,
): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + secret).digest("hex");
}

/**
 * Parameter unggah bertanda tangan untuk browser. PNG diunggah langsung dari
 * browser ke Cloudinary supaya tidak kena batas body function Vercel (±4,5 MB).
 */
export function uploadSignature(id: string): {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  public_id: string;
  signature: string;
} | null {
  const found = credentials();
  if (!found) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = cloudinaryFolder();
  const params = { folder, public_id: id, timestamp };

  return {
    cloudName: found.cloudName,
    apiKey: found.apiKey,
    timestamp,
    folder,
    public_id: id,
    signature: sign(params, found.apiSecret),
  };
}

/** Cek aset masih ada (HEAD ke URL baca). 404 = sudah dihapus/kedaluwarsa. */
export async function cloudinaryAssetExists(id: string): Promise<boolean> {
  const url = cloudinaryAssetUrl(id);
  if (!url) return false;

  try {
    const response = await fetch(url, {
      method: "HEAD",
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Baca isi strip sebagai stream + tipe MIME aslinya (PNG atau JPEG). */
export async function cloudinaryFetchAsset(
  id: string,
): Promise<{ stream: ReadableStream<Uint8Array>; contentType: string } | null> {
  const url = cloudinaryAssetUrl(id);
  if (!url) return null;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok || !response.body) return null;
    return {
      stream: response.body,
      contentType: response.headers.get("content-type") ?? "image/png",
    };
  } catch {
    return null;
  }
}

/** Hapus aset. Best effort: kalau gagal, link tetap mati karena id kedaluwarsa. */
export async function cloudinaryDestroy(id: string): Promise<void> {
  const found = credentials();
  if (!found) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = cloudinaryPublicId(id);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: found.apiKey,
    signature: sign({ public_id: publicId, timestamp }, found.apiSecret),
  });

  try {
    await fetch(`${API_HOST}/${found.cloudName}/image/destroy`, {
      method: "POST",
      body,
    });
  } catch {
    // diamkan; tidak ada yang bisa dilakukan saat offline
  }
}

/**
 * Daftar public_id strip yang sudah lewat masa berlaku. Dipakai pembersihan
 * malas — Cloudinary tidak punya TTL, jadi kita yang menghapus.
 */
export async function cloudinaryListExpired(
  isExpired: (id: string) => boolean,
): Promise<string[]> {
  const found = credentials();
  if (!found) return [];

  const prefix = `${cloudinaryFolder()}/`;
  const authorization = `Basic ${Buffer.from(
    `${found.apiKey}:${found.apiSecret}`,
  ).toString("base64")}`;

  const expired: string[] = [];
  let cursor: string | undefined;

  try {
    do {
      const query = new URLSearchParams({ prefix, max_results: "500" });
      if (cursor) query.set("next_cursor", cursor);

      const response = await fetch(
        `${API_HOST}/${found.cloudName}/resources/image/upload?${query}`,
        { headers: { authorization }, cache: "no-store" },
      );
      if (!response.ok) break;

      const data = (await response.json()) as {
        resources?: { public_id: string }[];
        next_cursor?: string;
      };

      for (const resource of data.resources ?? []) {
        if (!resource.public_id.startsWith(prefix)) continue;
        const id = resource.public_id.slice(prefix.length);
        if (isExpired(id)) expired.push(id);
      }

      cursor = data.next_cursor;
    } while (cursor);
  } catch {
    // pembersihan bersifat best effort
  }

  return expired;
}
