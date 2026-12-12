import { isCloudinaryEnabled, uploadSignature } from "@/lib/server/cloudinary";
import { isCloudMode, purgeExpired } from "@/lib/server/strip-store";
import {
  expiresAtFromStripId,
  isStripId,
  STRIP_TTL_MS,
} from "@/lib/strip-id";

/** Batas selisih jam klien vs server saat menentukan masa berlaku link. */
const SKEW_MS = 60 * 60 * 1000;

/**
 * Parameter unggah bertanda tangan untuk Cloudinary. Browser mengunggah PNG
 * langsung ke Cloudinary, jadi tidak kena batas body function Vercel (±4,5 MB)
 * dan server tidak pernah menyentuh file-nya.
 */
export async function POST(request: Request) {
  if (!isCloudMode()) {
    return Response.json(
      { error: "Mode Cloudinary tidak aktif." },
      { status: 501 },
    );
  }
  if (!isCloudinaryEnabled()) {
    return Response.json(
      { error: "CLOUDINARY_URL belum diisi." },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as
    | { id?: unknown }
    | null;
  const id = typeof body?.id === "string" ? body.id : "";

  if (!isStripId(id)) {
    return Response.json({ error: "Nama file tidak dikenal." }, { status: 400 });
  }

  const expiresAt = expiresAtFromStripId(id);
  if (expiresAt === null) {
    return Response.json({ error: "Masa berlaku link tidak ada." }, { status: 400 });
  }

  const now = Date.now();
  if (Math.abs(expiresAt - (now + STRIP_TTL_MS)) > SKEW_MS) {
    return Response.json(
      { error: "Masa berlaku link tidak wajar." },
      { status: 400 },
    );
  }

  await purgeExpired(now);

  const signed = uploadSignature(id);
  if (!signed) {
    return Response.json(
      { error: "CLOUDINARY_URL tidak bisa dibaca." },
      { status: 503 },
    );
  }

  return Response.json(signed);
}
