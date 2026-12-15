import { openStrip } from "@/lib/server/strip-store";

/**
 * File strip (PNG, atau JPEG bila mode Cloudinary mengompres).
 * `?download=1` memaksa unduhan dengan nama file aslinya.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const strip = await openStrip(id);

  if (!strip) {
    return new Response("Link sudah kedaluwarsa atau tidak ditemukan.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const download = new URL(request.url).searchParams.has("download");
  const headers = new Headers({
    "content-type": strip.contentType,
    "cache-control": "private, max-age=86400",
  });

  if (strip.body instanceof Uint8Array) {
    headers.set("content-length", String(strip.body.byteLength));
  }

  if (download) {
    const ext = strip.contentType.includes("jpeg") ? "jpg" : "png";
    const filename = strip.meta.filename.replace(/\.png$/i, `.${ext}`);
    headers.set("content-disposition", `attachment; filename="${filename}"`);
  }

  return new Response(strip.body as BodyInit, { headers });
}
