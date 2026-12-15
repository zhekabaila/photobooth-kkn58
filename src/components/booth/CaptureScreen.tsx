"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BoothSettings } from "@/components/booth/BoothSettings";
import { ShotThumb } from "@/components/booth/ShotThumb";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FullscreenButton } from "@/components/ui/FullscreenButton";
import { EVENT } from "@/config/event";
import { useCamera } from "@/hooks/useCamera";
import { useCountdown } from "@/hooks/useCountdown";
import { usePrimaryShortcut } from "@/hooks/usePrimaryShortcut";
import { SHOT_COUNT } from "@/lib/booth-reducer";
import { captureFrame } from "@/lib/capture";
import { cn } from "@/lib/cn";

/** Jeda sebelum hitung mundur berikutnya (mode otomatis). */
const GAP_MS = 1500;
const FLASH_MS = 180;

type Props = {
  shots: (ImageBitmap | null)[];
  activeSlot: number;
  retakeOnly: boolean;
  timer: 3 | 5;
  mirror: boolean;
  portrait: boolean;
  onTimerChange: (timer: 3 | 5) => void;
  onMirrorChange: (mirror: boolean) => void;
  onPortraitChange: (portrait: boolean) => void;
  onShot: (shot: ImageBitmap) => void;
  onCancel: () => void;
};

export function CaptureScreen({
  shots,
  activeSlot,
  retakeOnly,
  timer,
  mirror,
  portrait,
  onTimerChange,
  onMirrorChange,
  onPortraitChange,
  onShot,
  onCancel,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { status, error, devices, deviceId, selectDevice, retry } = useCamera(
    true,
    videoRef,
  );

  const [flash, setFlash] = useState(false);
  const [captureError, setCaptureError] = useState<{
    slot: number;
    message: string;
  } | null>(null);
  /** Dinaikkan untuk menjalankan ulang jeda + hitung mundur. */
  const [attempt, setAttempt] = useState(0);
  /** Slot yang sudah boleh dihitung mundur. Mode potret menunggu klik dulu. */
  const [armedSlot, setArmedSlot] = useState<number | null>(null);
  const capturedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);

  const shoot = useCallback(async () => {
    const video = videoRef.current;
    if (!video || capturedRef.current) return;

    capturedRef.current = true;
    try {
      const shot = await captureFrame(video, { mirror });
      setFlash(true);
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      flashTimerRef.current = window.setTimeout(
        () => setFlash(false),
        FLASH_MS,
      );
      onShot(shot);
    } catch (caught) {
      capturedRef.current = false;
      setCaptureError({
        slot: activeSlot,
        message: caught instanceof Error ? caught.message : "Gagal memotret.",
      });
    }
  }, [activeSlot, mirror, onShot]);

  const { count, start, cancel } = useCountdown({
    onComplete: () => {
      void shoot();
    },
  });

  const armed = armedSlot === activeSlot;
  /** Sesi baru dianggap berjalan setelah ada foto atau saat mengulang satu foto. */
  const started = retakeOnly || shots.some((shot) => shot !== null);

  // slot baru: boleh memotret lagi (armed otomatis gugur karena slotnya beda)
  useEffect(() => {
    capturedRef.current = false;
  }, [activeSlot]);

  // mode otomatis: jeda 1,5 detik lalu hitung mundur sendiri
  useEffect(() => {
    // foto pertama tetap menunggu tombol Mulai
    if (!started) return;
    // mode potret berhenti di tiap foto; ulangi satu foto tetap jalan sendiri
    if (portrait && !retakeOnly) return;
    if (status !== "ready" || armed) return;
    // setelah gagal motret, tunggu tombol Coba lagi agar tidak mengulang terus
    if (captureError && captureError.slot === activeSlot) return;

    const gap = window.setTimeout(() => setArmedSlot(activeSlot), GAP_MS);
    return () => window.clearTimeout(gap);
  }, [
    started,
    portrait,
    retakeOnly,
    status,
    armed,
    activeSlot,
    captureError,
  ]);

  // hitung mundur baru jalan setelah slot ini "armed"
  useEffect(() => {
    if (!armed || status !== "ready") return;
    if (captureError && captureError.slot === activeSlot) return;

    start(timer);
    return () => cancel();
  }, [armed, status, activeSlot, timer, attempt, captureError, start, cancel]);

  const retryCapture = useCallback(() => {
    setCaptureError(null);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const counting = count !== null && count > 0;
  const shotNumber = Math.min(activeSlot + 1, SHOT_COUNT);
  const allEmpty = shots.every((shot) => shot === null);
  const currentError =
    captureError && captureError.slot === activeSlot
      ? captureError.message
      : null;
  const cameraError = status === "error" ? error : null;
  const canArm = status === "ready" && !counting && currentError === null;

  const arm = useCallback(() => {
    if (!canArm) return;
    setArmedSlot(activeSlot);
  }, [canArm, activeSlot]);

  // Spasi = mulai / lanjut, sama seperti tombol utama.
  usePrimaryShortcut(canArm ? arm : null);

  const actionLabel = counting
    ? "Siap-siap…"
    : retakeOnly
      ? `Ulangi foto ${shotNumber}`
      : allEmpty
        ? "Mulai foto"
        : `Lanjut foto ${shotNumber}`;

  const hint = counting
    ? "Siap-siap…"
    : allEmpty
      ? "Tekan Mulai foto kalau sudah siap."
      : portrait && !retakeOnly
        ? "Tiap foto ditekan dulu, tidak jalan sendiri."
        : "Jeda sebentar, hitung mundur jalan sendiri.";

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image
            src="/logo-kkn58.png"
            alt={`Logo ${EVENT.group}`}
            width={112}
            height={112}
            priority
            className="size-12 shrink-0 md:size-14"
          />
          <div>
            <h1 className="font-display text-lg font-extrabold leading-tight md:text-xl">
              {EVENT.short} Photobooth
            </h1>
            <p className="text-sm">
              <span className="font-bold">
                Foto {shotNumber} dari {SHOT_COUNT}
              </span>{" "}
              · {hint}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {devices.length > 1 ? (
            <label className="flex items-center gap-2 text-sm font-bold">
              Kamera
              <select
                id="camera-select"
                name="camera"
                value={deviceId ?? ""}
                onChange={(event) => selectDevice(event.target.value)}
                className="max-w-52 rounded-btn border-[3px] border-ink bg-paper px-2 py-1 font-bold focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-primary"
              >
                {devices.map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Kamera ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <FullscreenButton />

          <Button variant="paper" onClick={onCancel}>
            Batal
          </Button>
        </div>
      </header>

      <div
        className={cn(
          "grid flex-1 content-center gap-4",
          cameraError
            ? "md:grid-cols-1"
            : "md:grid-cols-[1fr_11rem] md:items-stretch md:content-stretch",
        )}
      >
        <div className="mx-auto w-full max-w-[calc((100vh-18rem)*1.758)] self-start">
          <div
            className={cn(
              "relative overflow-hidden rounded-card border-[3px] border-ink bg-ink shadow-hard",
              cameraError && "hidden",
            )}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Pratinjau kamera"
              className={cn(
                "block aspect-[1680/956] w-full bg-ink object-cover",
                mirror && "scale-x-[-1]",
              )}
            />

            {counting ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <span
                  aria-live="assertive"
                  className="grid size-36 place-items-center rounded-full border-[6px] border-ink bg-sun font-display text-7xl font-extrabold leading-none text-ink md:size-44 md:text-8xl"
                >
                  {count}
                </span>
              </div>
            ) : null}

            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-0 bg-paper transition-opacity duration-150",
                flash ? "opacity-100" : "opacity-0",
              )}
            />

            {status === "starting" ? (
              <div className="absolute inset-0 grid place-items-center bg-ink/60">
                <span className="rounded-full border-[3px] border-ink bg-paper px-5 py-2 font-bold text-ink">
                  Menyiapkan kamera…
                </span>
              </div>
            ) : null}
          </div>

          {cameraError ? (
            <Card className="mx-auto flex w-full max-w-md flex-col gap-3 p-5">
              <p className="font-display text-xl font-extrabold">
                {cameraError.title}
              </p>
              <p className="text-sm">{cameraError.detail}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="coral" onClick={retry}>
                  Coba lagi
                </Button>
                <Button variant="paper" onClick={onCancel}>
                  Batal
                </Button>
              </div>
            </Card>
          ) : null}
        </div>

        {cameraError ? null : (
          <div className="flex flex-col gap-2 md:justify-between">
            <div className="flex flex-row items-start gap-2 md:flex-col">
              {Array.from({ length: SHOT_COUNT }, (_, index) => (
                <ShotThumb
                  key={index}
                  shot={shots[index] ?? null}
                  label={index + 1}
                  active={index === activeSlot}
                />
              ))}
            </div>

            <Button size="md" onClick={arm} disabled={!canArm} block>
              {actionLabel}
            </Button>
          </div>
        )}
      </div>

      <BoothSettings
        timer={timer}
        mirror={mirror}
        portrait={portrait}
        onTimerChange={onTimerChange}
        onMirrorChange={onMirrorChange}
        onPortraitChange={onPortraitChange}
      />

      {currentError ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm font-bold">
            {currentError}
          </p>
          <Button variant="coral" onClick={retryCapture}>
            Coba lagi
          </Button>
        </div>
      ) : null}

      <p className="text-xs">
        Spasi = mulai / lanjut · Esc = batal sesi · Foto hanya keluar kalau
        kamu bagikan.
      </p>
    </div>
  );
}
