"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useFullscreen } from "@/hooks/useFullscreen";
import { cn } from "@/lib/cn";

type Props = {
  className?: string;
};

/** Tombol ikon layar penuh. */
export function FullscreenButton({ className }: Props) {
  const { active, toggle } = useFullscreen();

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={active}
      aria-label={active ? "Keluar layar penuh" : "Layar penuh"}
      title={active ? "Keluar layar penuh" : "Layar penuh"}
      className={cn(
        "inline-grid size-14 place-items-center rounded-btn border-[3px] border-ink bg-paper text-ink shadow-hard",
        "transition-[translate,box-shadow] duration-150",
        "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard-lg",
        "active:translate-x-1.5 active:translate-y-1.5 active:shadow-none",
        "focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-primary",
        className,
      )}
    >
      {active ? (
        <Minimize2 aria-hidden className="size-5" />
      ) : (
        <Maximize2 aria-hidden className="size-5" />
      )}
    </button>
  );
}
