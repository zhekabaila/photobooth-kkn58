"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";

const TIMERS = [3, 5] as const;

type Props = {
  timer: 3 | 5;
  mirror: boolean;
  portrait: boolean;
  onTimerChange: (timer: 3 | 5) => void;
  onMirrorChange: (mirror: boolean) => void;
  onPortraitChange: (portrait: boolean) => void;
};

/** Pengaturan ringkas yang menempel di layar kamera. Tema dipilih di layar hasil. */
export function BoothSettings({
  timer,
  mirror,
  portrait,
  onTimerChange,
  onMirrorChange,
  onPortraitChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-card border-[3px] border-ink bg-paper px-4 py-3 shadow-hard">
      <div
        role="group"
        aria-label="Timer per foto"
        className="flex items-center gap-2"
      >
        <span className="text-sm font-bold">Timer</span>
        <div className="flex gap-2">
          {TIMERS.map((value) => {
            const selected = timer === value;
            return (
              <Button
                key={value}
                size="sm"
                variant={selected ? "primary" : "paper"}
                aria-pressed={selected}
                onClick={() => onTimerChange(value)}
              >
                {selected ? <Check aria-hidden className="size-4" /> : null}
                {value} detik
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm font-bold">Mirror</span>
        <Toggle
          checked={mirror}
          onChange={onMirrorChange}
          label={mirror ? "Aktif" : "Mati"}
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm font-bold">Mode potret</span>
        <Toggle
          checked={portrait}
          onChange={onPortraitChange}
          label={portrait ? "Aktif" : "Mati"}
        />
      </div>
    </div>
  );
}
