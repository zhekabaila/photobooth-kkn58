import { EVENT } from "@/config/event";

/** Kanvas strip: 2000×6000. */
export const CANVAS = { width: 2000, height: 6000 } as const;

/**
 * Area foto di dalam strip: rasio 1680:956.
 * x dipilih 160 agar sisa di dalam jendela (x=100, w=1800) simetris 60px kiri-kanan.
 * ARCHITECTURE.md menulis x=136, yang menyisakan 36px kiri dan 84px kanan.
 */
export const SLOT = { x: 160, width: 1680, height: 956 } as const;
export const SLOT_Y = [340, 1592, 2844, 4084] as const;

/** Jendela browser: x=100, y=slotY-170, 1800×1162, border 12, bayangan 24. */
export const WINDOW = {
  x: 100,
  offsetY: -170,
  width: 1800,
  height: 1162,
  border: 12,
  shadow: 24,
} as const;

/** Title bar jendela dan border foto. */
export const TITLE_BAR = 170;
export const PHOTO_BORDER = 8;

/** Address bar: hanya dekorasi teks, satu per jendela. */
export const ADDRESSES = [
  "sindangraja.kkn58",
  "unsil.ac.id",
  "kkn58.sindangraja",
  "see-you-at-unsil",
] as const;

/** Pola titik di background. */
export const DOT_PATTERN = { spacing: 64, radius: 9, alpha: 0.25 } as const;

/** Stiker: teks 84px, padding 44×28 (tinggi pill 140). */
export const STICKER_STYLE = { size: 84, paddingX: 44, paddingY: 28 } as const;

/** Footer di y 5100–6000. */
export const FOOTER = {
  top: 5100,
  textX: 720,
  textMaxWidth: 1150,
  logo: { x: 130, y: 5200, size: 520 },
  short: { size: 240, y: 5240 },
  village: { size: 110, y: 5510 },
  university: { size: 80, y: 5640 },
  meta: { size: 60, y: 5850 },
} as const;

/** Stiker: miring -6°..6°, tidak di tengah wajah. */
export const STICKERS = [
  { text: "Senyum dulu!", tone: "sun", x: 1000, y: 85, rotate: -4 },
  { text: `< ${EVENT.short} >`, tone: "coral", x: 460, y: 1377, rotate: -6 },
  { text: "Our Memories!", tone: "paper", x: 1560, y: 2629, rotate: 5 },
  { text: "Calon Mahasiswa Unsil", tone: "pink", x: 660, y: 3875, rotate: -5 },
] as const;
