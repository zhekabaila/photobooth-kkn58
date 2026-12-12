import { SLOT } from "@/config/frame";

export type CaptureOptions = {
  /** Cermin horizontal, sama dengan preview. */
  mirror?: boolean;
};

/**
 * Ambil frame video, center-crop ke rasio 1680:956, kembalikan sebagai ImageBitmap.
 */
export async function captureFrame(
  video: HTMLVideoElement,
  { mirror = false }: CaptureOptions = {},
): Promise<ImageBitmap> {
  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;

  if (!videoWidth || !videoHeight) {
    throw new Error("Kamera belum siap. Tunggu sebentar lalu coba lagi.");
  }

  const aspect = SLOT.width / SLOT.height;

  let sourceWidth = videoWidth;
  let sourceHeight = Math.round(videoWidth / aspect);
  if (sourceHeight > videoHeight) {
    sourceHeight = videoHeight;
    sourceWidth = Math.round(videoHeight * aspect);
  }

  const sourceX = Math.round((videoWidth - sourceWidth) / 2);
  const sourceY = Math.round((videoHeight - sourceHeight) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = SLOT.width;
  canvas.height = SLOT.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mirror) {
    ctx.translate(SLOT.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(
    video,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    SLOT.width,
    SLOT.height,
  );

  return createImageBitmap(canvas).finally(() => {
    // lepas memori canvas sementara (1680×956 ≈ 6,4 MB per foto)
    canvas.width = 0;
    canvas.height = 0;
  });
}
