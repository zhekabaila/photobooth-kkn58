import { publicOrigin } from "@/lib/server/public-origin";
import {
  createStrip,
  isCloudMode,
  MAX_STRIP_BYTES,
  storageOffline,
} from "@/lib/server/strip-store";
import { CLOUDINARY_UPLOAD_LIMIT } from "@/lib/strip-id";

/**
 * Info penyimpanan untuk klien:
 * - `cloudinary` → browser unggah langsung ke Cloudinary (Vercel). `maxBytes`
 *   adalah target aman di bawah batas 10 MB Cloudinary; klien mengompres kalau
 *   PNG lebih besar dari itu.
 * - `local`      → PNG dikirim ke route ini dan disimpan di SQLite laptop.
 * `origin` dipakai untuk menyusun link supaya `localhost` tetap bisa di-scan HP.
 */
export async function GET(request: Request) {
  return Response.json({
    mode: isCloudMode() ? "cloudinary" : "local",
    maxBytes: isCloudMode() ? CLOUDINARY_UPLOAD_LIMIT : MAX_STRIP_BYTES,
    origin: publicOrigin(request),
  });
}

/**
 * Simpan strip untuk dibagikan 24 jam (mode lokal/SQLite).
 * Body = PNG mentah dari canvas, bukan multipart/form-data.
 * Di Vercel, browser mengunggah langsung ke Cloudinary lewat `/api/share/sign`
 * karena body request function dibatasi ±4,5 MB.
 */
export async function POST(request: Request) {
  if (isCloudMode()) {
    return Response.json(
      { error: "Mode Cloudinary memakai unggah langsung dari browser." },
      { status: 409 },
    );
  }

  if (storageOffline()) {
    return Response.json(
      {
        error:
          "Penyimpanan share belum disiapkan. Isi CLOUDINARY_URL di environment project ini.",
      },
      { status: 503 },
    );
  }

  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("image/png")) {
    return Response.json(
      { error: "Hanya PNG yang bisa dibagikan." },
      { status: 415 },
    );
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_STRIP_BYTES) {
    return Response.json(
      { error: "Foto terlalu besar untuk dibagikan." },
      { status: 413 },
    );
  }

  let png: Uint8Array;
  try {
    png = new Uint8Array(await request.arrayBuffer());
  } catch {
    return Response.json({ error: "Gagal membaca foto." }, { status: 400 });
  }

  if (png.byteLength === 0) {
    return Response.json({ error: "Fotonya kosong." }, { status: 400 });
  }
  if (png.byteLength > MAX_STRIP_BYTES) {
    return Response.json(
      { error: "Foto terlalu besar untuk dibagikan." },
      { status: 413 },
    );
  }

  const meta = await createStrip(png);

  return Response.json({
    id: meta.id,
    url: `${publicOrigin(request)}/s/${meta.id}`,
    filename: meta.filename,
    expiresAt: meta.expiresAt,
  });
}
