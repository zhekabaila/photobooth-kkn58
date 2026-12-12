import { openStrip } from "@/lib/server/strip-store";

/** PNG strip. `?download=1` memaksa unduhan dengan nama file aslinya. */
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
    "content-type": "image/png",
    "cache-control": "private, max-age=86400",
  });

  if (strip.body instanceof Uint8Array) {
    headers.set("content-length", String(strip.body.byteLength));
  }

  if (download) {
    headers.set(
      "content-disposition",
      `attachment; filename="${strip.meta.filename}"`,
    );
  }

  return new Response(strip.body as BodyInit, { headers });
}
