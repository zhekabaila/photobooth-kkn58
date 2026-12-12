import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/cn";

type Tone = "sun" | "coral" | "pink" | "leaf" | "paper";
type Size = "sm" | "md";

const TONES: Record<Tone, string> = {
  sun: "bg-sun",
  coral: "bg-coral",
  pink: "bg-pink",
  leaf: "bg-leaf",
  paper: "bg-paper",
};

const SIZES: Record<Size, string> = {
  sm: "px-3 py-1 text-sm",
  md: "px-5 py-2 text-lg",
};

export type StickerProps = ComponentProps<"span"> & {
  tone?: Tone;
  size?: Size;
  /** Derajat kemiringan, -6..6. */
  rotate?: number;
};

export function Sticker({
  tone = "sun",
  size = "md",
  rotate = 0,
  className,
  style,
  ...props
}: StickerProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-[3px] border-ink font-display font-extrabold text-ink shadow-hard",
        TONES[tone],
        SIZES[size],
        className,
      )}
      style={{ ...style, rotate: `${rotate}deg` } as CSSProperties}
      {...props}
    />
  );
}
