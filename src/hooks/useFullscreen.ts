"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Masuk/keluar layar penuh.
 * `active` ikut event `fullscreenchange`, jadi keluar lewat Esc pun terbaca.
 */
export function useFullscreen() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // browser bisa menolak (butuh gesture atau kebijakan)
    }
  }, []);

  return { active, toggle };
}
