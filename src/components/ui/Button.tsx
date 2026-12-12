import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "coral" | "sun" | "pink" | "paper";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-paper",
  coral: "bg-coral text-ink",
  sun: "bg-sun text-ink",
  pink: "bg-pink text-ink",
  paper: "bg-paper text-ink",
};

const SIZES: Record<Size, string> = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-14 px-6 text-base",
  lg: "min-h-16 px-8 text-lg",
};

type StyleProps = {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  className?: string;
};

/** Kelas tombol, dipakai juga oleh tautan yang harus tampil seperti tombol. */
export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
  className,
}: StyleProps = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-btn border-[3px] border-ink font-bold",
    "shadow-hard transition-[translate,box-shadow] duration-150",
    "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard-lg",
    "active:translate-x-1.5 active:translate-y-1.5 active:shadow-none",
    "focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-primary",
    "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
    VARIANTS[variant],
    SIZES[size],
    block && "w-full",
    className,
  );
}

export type ButtonProps = ComponentProps<"button"> & StyleProps & {
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, block, className })}
      {...props}
    >
      {loading ? "Memproses…" : children}
    </button>
  );
}
