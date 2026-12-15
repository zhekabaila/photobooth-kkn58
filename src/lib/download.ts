import { CANVAS } from "@/config/frame";

/** Nama file: kkn58-YYYYMMDD-HHmmss.png */
export function stripFileName(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("");
  const time = [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join("");
  return `kkn58-${stamp}-${time}.png`;
}

/** Blob dari canvas dengan tipe & kualitas tertentu (mis. JPEG terkompresi). */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat gambar."));
      },
      type,
      quality,
    );
  });
}

/** PNG dari canvas strip, lewat toBlob (bukan toDataURL). */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  if (canvas.width !== CANVAS.width || canvas.height !== CANVAS.height) {
    return Promise.reject(
      new Error(`Ukuran canvas harus ${CANVAS.width}×${CANVAS.height}.`),
    );
  }

  return canvasToBlob(canvas, "image/png");
}

/** Unduh blob lewat <a download>, lalu lepaskan object URL. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  try {
    link.click();
    // beri waktu browser memulai unduhan sebelum URL dilepas
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch (caught) {
    URL.revokeObjectURL(url);
    throw caught;
  } finally {
    link.remove();
  }
}

/** Unduh strip apa adanya dari canvas pratinjau. */
export async function downloadStrip(
  canvas: HTMLCanvasElement,
  date = new Date(),
): Promise<string> {
  const blob = await canvasToPngBlob(canvas);
  const filename = stripFileName(date);
  downloadBlob(blob, filename);
  return filename;
}
