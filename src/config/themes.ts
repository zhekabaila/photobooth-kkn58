/**
 * Token warna sebagai hex untuk canvas.
 * Nilai harus sama dengan `src/app/globals.css`.
 */
export const TOKENS = {
  primary: "#506339",
  ink: "#14180f",
  paper: "#f4f8e8",
  sun: "#ffd23f",
  coral: "#ff7a45",
  pink: "#ff90c2",
  leaf: "#b7e36b",
} as const;

export type TokenName = keyof typeof TOKENS;

export type ThemeId = "hijau" | "kuning" | "pink";

export type Theme = {
  id: ThemeId;
  label: string;
  /** Background frame. */
  bg: string;
  /** Warna teks di atas background frame. */
  onBg: string;
};

export const THEMES: Record<ThemeId, Theme> = {
  hijau: { id: "hijau", label: "Hijau", bg: TOKENS.primary, onBg: TOKENS.paper },
  kuning: { id: "kuning", label: "Kuning", bg: TOKENS.sun, onBg: TOKENS.ink },
  pink: { id: "pink", label: "Pink", bg: TOKENS.pink, onBg: TOKENS.ink },
};

export const DEFAULT_THEME: ThemeId = "hijau";

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
