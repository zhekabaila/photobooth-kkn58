import { Bricolage_Grotesque, Inter } from "next/font/google";

/** Judul dan stiker: Bricolage Grotesque 800. */
export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

/** Isi: Inter 500/700. */
export const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** Nama font untuk canvas. Nama di next/font sudah di-hash. */
export const FONT_FAMILY = {
  display: displayFont.style.fontFamily,
  body: bodyFont.style.fontFamily,
} as const;
