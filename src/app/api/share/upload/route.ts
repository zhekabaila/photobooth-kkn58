import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

import { isBlobMode, purgeExpired } from "@/lib/server/strip-store";
import {
  expiresAtFromStripId,
  isStripId,
  MAX_STRIP_BYTES,
  STRIP_TTL_MS,
  stripPathname,
} from "@/lib/strip-id";

/** Batas selisih jam klien vs server saat menentukan masa berlaku link. */
const SKEW_MS = 60 * 60 * 1000;

/**
 * Token unggah langsung ke Vercel Blob. Browser mengunggah PNG-nya sendiri,
 * jadi tidak kena batas body ±4,5 MB milik serverless function.
 */
export async function POST(request: Request) {
  if (!isBlobMode()) {
    return Response.json(
      { error: "Penyimpanan Blob tidak aktif." },
      { status: 501 },
    );
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) {
    return Response.json({ error: "Permintaan tidak dikenal." }, { status: 400 });
  }

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const id = pathname.replace(/^strips\//, "").replace(/\.png$/, "");

        if (!isStripId(id) || pathname !== stripPathname(id)) {
          throw new Error("Nama file tidak dikenal.");
        }

        const expiresAt = expiresAtFromStripId(id);
        if (expiresAt === null) throw new Error("Masa berlaku link tidak ada.");

        const now = Date.now();
        if (Math.abs(expiresAt - (now + STRIP_TTL_MS)) > SKEW_MS) {
          throw new Error("Masa berlaku link tidak wajar.");
        }

        await purgeExpired(now);

        return {
          allowedContentTypes: ["image/png"],
          maximumSizeInBytes: MAX_STRIP_BYTES,
          addRandomSuffix: false,
          cacheControlMaxAge: 60 * 60 * 24,
        };
      },
      // Tidak ada yang perlu dicatat setelah unggahan selesai.
      onUploadCompleted: async () => {},
    });

    return Response.json(json);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unggahan ditolak." },
      { status: 400 },
    );
  }
}
