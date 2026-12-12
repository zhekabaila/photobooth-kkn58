import { stripFileName } from "@/lib/download";
import { publicOrigin } from "@/lib/server/public-origin";
import { createStrip, MAX_STRIP_BYTES } from "@/lib/server/strip-store";

/**
 * Simpan strip untuk dibagikan 24 jam.
 * Body = PNG mentah dari canvas, bukan multipart/form-data.
 */
export async function POST(request: Request) {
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

  const now = Date.now();
  const meta = createStrip(png, stripFileName(new Date(now)), now);

  return Response.json({
    id: meta.id,
    url: `${publicOrigin(request)}/s/${meta.id}`,
    filename: meta.filename,
    expiresAt: meta.expiresAt,
  });
}
