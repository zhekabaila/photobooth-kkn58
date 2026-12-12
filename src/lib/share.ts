import { EVENT } from "@/config/event";
import { canvasToPngBlob, stripFileName } from "@/lib/download";

type ShareNavigator = Navigator & {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
};

/** Web Share API hanya dipakai bila browser bisa membagikan file PNG. */
export function canShareStrip(): boolean {
  if (typeof navigator === "undefined" || typeof File === "undefined") {
    return false;
  }

  const nav = navigator as ShareNavigator;
  if (typeof nav.share !== "function" || typeof nav.canShare !== "function") {
    return false;
  }

  try {
    const probe = new File([new Blob([], { type: "image/png" })], "probe.png", {
      type: "image/png",
    });
    return nav.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export type ShareResult = "shared" | "cancelled";

/** Bagikan strip sebagai file PNG. Batal oleh pengguna bukan error. */
export async function shareStrip(
  canvas: HTMLCanvasElement,
  date = new Date(),
): Promise<ShareResult> {
  const nav = navigator as ShareNavigator;
  if (typeof nav.share !== "function") {
    throw new Error("Browser ini belum bisa membagikan file.");
  }

  const blob = await canvasToPngBlob(canvas);
  const file = new File([blob], stripFileName(date), { type: "image/png" });

  try {
    await nav.share({ files: [file], title: `${EVENT.short} Photobooth` });
    return "shared";
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === "AbortError") {
      return "cancelled";
    }
    throw caught;
  }
}
