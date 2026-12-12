import { readStrip } from "@/lib/server/strip-store";

/** PNG strip. `?download=1` memaksa unduhan dengan nama file aslinya. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const strip = readStrip(id);

  if (!strip) {
    return new Response("Link sudah kedaluwarsa atau tidak ditemukan.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const download = new URL(request.url).searchParams.has("download");
  // Salin ke Uint8Array dengan ArrayBuffer biasa agar valid sebagai body Response.
  const png = new Uint8Array(strip.png);

  const headers = new Headers({
    "content-type": "image/png",
    "content-length": String(png.byteLength),
    "cache-control": "private, max-age=86400",
  });

  if (download) {
    headers.set(
      "content-disposition",
      `attachment; filename="${strip.filename}"`,
    );
  }

  return new Response(png, { headers });
}
