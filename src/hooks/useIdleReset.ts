"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const ACTIVITY = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
] as const;

/**
 * Hitung mundur "diam". Memanggil `onReset` setelah `seconds` tanpa aktivitas.
 * Mengembalikan sisa detik dan `stay()` untuk mengulang hitungan.
 * `paused` mematikan hitungan, misalnya saat QR untuk peserta sedang tampil.
 */
export function useIdleReset(
  seconds: number,
  onReset: () => void,
  paused = false,
) {
  const [remaining, setRemaining] = useState(seconds);
  const onResetRef = useRef(onReset);
  const stayRef = useRef<() => void>(() => {});

  useEffect(() => {
    onResetRef.current = onReset;
  }, [onReset]);

  useEffect(() => {
    if (paused) return;

    const deadline = () => Date.now() + seconds * 1000;
    let target = deadline();

    const bump = () => {
      target = deadline();
      setRemaining(seconds);
    };
    stayRef.current = bump;

    const tick = () => {
      const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
        onResetRef.current();
      }
    };

    const timer = window.setInterval(tick, 250);
    ACTIVITY.forEach((name) =>
      window.addEventListener(name, bump, { passive: true }),
    );

    return () => {
      window.clearInterval(timer);
      ACTIVITY.forEach((name) => window.removeEventListener(name, bump));
    };
  }, [seconds, paused]);

  const stay = useCallback(() => stayRef.current(), []);

  return { remaining: paused ? seconds : remaining, stay };
}
