"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Options = {
  /** Dipanggil sekali saat hitungan mencapai 0. */
  onComplete: () => void;
  /** Jeda antar angka, default 1000 ms. */
  intervalMs?: number;
};

/**
 * Hitung mundur 1 detik per angka.
 * `count` bernilai null saat tidak berjalan.
 */
export function useCountdown({ onComplete, intervalMs = 1000 }: Options) {
  const [count, setCount] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    clear();
    setCount(null);
  }, [clear]);

  const start = useCallback(
    (seconds: number) => {
      clear();
      let remaining = Math.max(1, Math.round(seconds));
      setCount(remaining);

      timerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          // interval dimatikan dulu supaya onComplete tidak pernah jalan dua kali
          clear();
          setCount(null);
          completeRef.current();
          return;
        }
        setCount(remaining);
      }, intervalMs);
    },
    [clear, intervalMs],
  );

  useEffect(() => clear, [clear]);

  return { count, start, cancel };
}
