"use client";

import { useEffect, useRef } from "react";
import { SLOT } from "@/config/frame";
import { cn } from "@/lib/cn";

type Props = {
  shot: ImageBitmap | null;
  label: number;
  active?: boolean;
};

/** Thumbnail 4:1 coretan ImageBitmap tanpa object URL. */
export function ShotThumb({ shot, label, active = false }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (shot) ctx.drawImage(shot, 0, 0, canvas.width, canvas.height);
  }, [shot]);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-btn border-[3px] border-ink bg-paper",
        active && "outline-4 outline-offset-[3px] outline-primary",
      )}
    >
      <canvas
        ref={canvasRef}
        width={SLOT.width / 4}
        height={SLOT.height / 4}
        className="block aspect-[1680/956] w-full"
      />
      <span
        className={cn(
          "absolute left-1 top-1 grid size-6 place-items-center rounded-full border-[3px] border-ink font-display text-xs font-extrabold",
          shot ? "bg-leaf text-ink" : "bg-paper text-ink",
        )}
      >
        {label}
      </span>
      {!shot && (
        <span className="pointer-events-none absolute inset-0 hidden place-items-center font-bold text-ink/70 md:grid">
          kosong
        </span>
      )}
    </div>
  );
}
