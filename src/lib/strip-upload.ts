import { canvasToBlob, canvasToPngBlob } from "@/lib/download";

/** Kualitas JPEG yang dicoba berurutan sampai ukurannya di bawah batas. */
const JPEG_QUALITIES = [0.92, 0.86, 0.8, 0.72];
/** Jangan perkecil resolusi di bawah 50% ukuran asli. */
const MIN_SCALE_RATIO = 0.5;

export type UploadFile = {
  blob: Blob;
  ext: "png" | "jpg";
};

/**
 * Siapkan file untuk diunggah ke Cloudinary.
 *
 * PNG 2000×6000 berisi foto bisa 12 MB, sedangkan Cloudinary membatasi unggahan
 * 10 MB per file. Kalau PNG sudah di bawah batas, kirim apa adanya. Kalau tidak,
 * konversi ke JPEG dengan kualitas menurun; kalau masih kebesaran, perkecil
 * resolusi bertahap. Hasil tetap tajam karena targetnya di bawah 10 MB.
 */
export async function stripUploadFile(
  canvas: HTMLCanvasElement,
  maxBytes: number,
): Promise<UploadFile> {
  const png = await canvasToPngBlob(canvas);
  if (png.size <= maxBytes) return { blob: png, ext: "png" };

  for (const quality of JPEG_QUALITIES) {
    const jpeg = await canvasToBlob(canvas, "image/jpeg", quality);
    if (jpeg.size <= maxBytes) return { blob: jpeg, ext: "jpg" };
  }

  // Foto sangat ramai/detail: kecilkan resolusi sedikit demi sedikit.
  const minWidth = Math.max(1, Math.round(canvas.width * MIN_SCALE_RATIO));
  const minHeight = Math.max(1, Math.round(canvas.height * MIN_SCALE_RATIO));
  let width = canvas.width;
  let height = canvas.height;

  while (width > minWidth || height > minHeight) {
    width = Math.max(minWidth, Math.round(width * 0.85));
    height = Math.max(minHeight, Math.round(height * 0.85));

    const small = document.createElement("canvas");
    small.width = width;
    small.height = height;
    const context = small.getContext("2d");
    if (!context) break;

    context.drawImage(canvas, 0, 0, width, height);
    const jpeg = await canvasToBlob(small, "image/jpeg", 0.82);
    if (jpeg.size <= maxBytes) return { blob: jpeg, ext: "jpg" };
  }

  throw new Error("Foto terlalu besar untuk dibagikan.");
}
