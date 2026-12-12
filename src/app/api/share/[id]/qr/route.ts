import QRCode from "qrcode";

import { publicOrigin } from "@/lib/server/public-origin";
import { getStripMeta } from "@/lib/server/strip-store";

/** QR berisi link `/s/<id>`, warnanya ikut token desain. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const meta = await getStripMeta(id);
  if (!meta) {
    return new Response("Link sudah kedaluwarsa atau tidak ditemukan.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const url = `${publicOrigin(request)}/s/${id}`;
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    width: 512,
    errorCorrectionLevel: "M",
    color: { dark: "#14180f", light: "#f4f8e8" },
  });

  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "private, max-age=86400",
    },
  });
}
