"use client";

import { useEffect, useRef } from "react";

/** Kontrol yang punya perilaku Spasi sendiri; jangan direbut. */
const INTERACTIVE =
  "input, select, textarea, a, [contenteditable='true'], [role='switch']";

/**
 * Spasi menjalankan aksi utama layar.
 * Bila fokus sedang di kontrol interaktif, biarkan perilaku bawaan browser.
 */
export function usePrimaryShortcut(action: (() => void) | null) {
  const actionRef = useRef(action);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== " " && event.key !== "Spacebar") return;

      const target = event.target as HTMLElement | null;
      if (target?.closest?.(INTERACTIVE)) return;
      // tombol yang sedang fokus tetap memakai aktivasi Spasi bawaan
      if (target instanceof HTMLElement && target.tagName === "BUTTON") return;

      const run = actionRef.current;
      if (!run) return;

      event.preventDefault();
      run();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
