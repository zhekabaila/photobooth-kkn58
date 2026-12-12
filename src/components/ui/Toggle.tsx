"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

export type ToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
};

export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  className,
}: ToggleProps) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex select-none items-center gap-3",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        role="switch"
        name="toggle"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden
        className={cn(
          // 80×48 dengan border 3px → ruang dalam 74×42.
          "relative inline-block h-12 w-20 rounded-full border-[3px] border-ink bg-paper shadow-hard transition-colors",
          "peer-checked:bg-leaf",
          "peer-focus-visible:outline-4 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-primary",
          // Knob 32px, sisa 5px di tiap sisi (atas, bawah, kiri, kanan).
          "after:absolute after:top-[5px] after:left-[5px] after:size-8 after:rounded-full after:border-[3px] after:border-ink after:bg-paper after:transition-transform after:content-['']",
          // 74 − 32 − (5 × 2) = 32px jarak geser.
          "peer-checked:after:translate-x-8",
        )}
      />
      <span className="font-bold">{label}</span>
    </label>
  );
}
