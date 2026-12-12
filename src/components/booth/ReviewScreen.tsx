"use client";

import { ShotThumb } from "@/components/booth/ShotThumb";
import { Button } from "@/components/ui/Button";
import { FullscreenButton } from "@/components/ui/FullscreenButton";
import { SHOT_COUNT } from "@/lib/booth-reducer";
import { usePrimaryShortcut } from "@/hooks/usePrimaryShortcut";

type Props = {
  shots: (ImageBitmap | null)[];
  onRetake: (index: number) => void;
  onRetakeAll: () => void;
  onBuild: () => void;
};

export function ReviewScreen({ shots, onRetake, onRetakeAll, onBuild }: Props) {
  const complete = shots.every((shot) => shot !== null);
  usePrimaryShortcut(complete ? onBuild : null);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold md:text-3xl">
            Cek fotonya
          </h1>
          <p className="text-sm">
            Ulangi foto yang kurang pas, atau langsung bikin strip.
          </p>
        </div>
        <FullscreenButton />
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: SHOT_COUNT }, (_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <ShotThumb shot={shots[index] ?? null} label={index + 1} />
            <Button variant="coral" onClick={() => onRetake(index)}>
              Ulangi foto {index + 1}
            </Button>
          </div>
        ))}
      </div>

      <footer className="flex flex-wrap items-center gap-2">
        <Button variant="paper" onClick={onRetakeAll}>
          Ulangi semua
        </Button>
        <Button onClick={onBuild} disabled={!complete}>
          Buat strip
        </Button>
      </footer>
    </div>
  );
}
