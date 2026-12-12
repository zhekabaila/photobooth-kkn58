"use client";

import { useEffect, useReducer, useRef } from "react";
import { CaptureScreen } from "@/components/booth/CaptureScreen";
import { ResultScreen } from "@/components/booth/ResultScreen";
import { ReviewScreen } from "@/components/booth/ReviewScreen";
import { boothReducer, createInitialState } from "@/lib/booth-reducer";
import { loadStripAssets } from "@/lib/render-strip";

export function Booth() {
  const [state, dispatch] = useReducer(boothReducer, null, createInitialState);

  // Esc = batal sesi di layar mana pun.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      dispatch({ type: "cancel" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Setelah klik mouse, lepas fokus tombol supaya Spasi berarti aksi utama,
  // bukan mengulang tombol yang terakhir diklik. Fokus keyboard tidak disentuh.
  useEffect(() => {
    const onPointerUp = () => {
      const element = document.activeElement;
      if (element instanceof HTMLElement && element.tagName === "BUTTON") {
        element.blur();
      }
    };
    window.addEventListener("pointerup", onPointerUp);
    return () => window.removeEventListener("pointerup", onPointerUp);
  }, []);

  // Tutup ImageBitmap yang sudah dibuang dari state supaya memorinya lepas.
  const previousShots = useRef<(ImageBitmap | null)[]>([]);
  useEffect(() => {
    const current = new Set(state.shots);
    for (const shot of previousShots.current) {
      if (shot && !current.has(shot)) shot.close();
    }
    previousShots.current = [...state.shots];
  }, [state.shots]);

  useEffect(() => {
    // panaskan cache font + logo sejak layar start, supaya strip tidak kosong
    // sesaat saat pertama kali dibuka.
    void loadStripAssets().catch(() => {
      // kalau gagal, ResultScreen yang menampilkan pesan error
    });

    return () => {
      // lepas semua foto yang masih tersimpan saat komponen dilepas
      for (const shot of previousShots.current) shot?.close();
      previousShots.current = [];
    };
  }, []);

  if (state.step === "capture") {
    return (
      <CaptureScreen
        key={state.round}
        shots={state.shots}
        activeSlot={state.activeSlot}
        retakeOnly={state.retakeOnly}
        timer={state.timer}
        mirror={state.mirror}
        portrait={state.portrait}
        onTimerChange={(timer) => dispatch({ type: "setTimer", timer })}
        onMirrorChange={(mirror) => dispatch({ type: "setMirror", mirror })}
        onPortraitChange={(portrait) =>
          dispatch({ type: "setPortrait", portrait })
        }
        onShot={(shot) => dispatch({ type: "captured", shot })}
        onCancel={() => dispatch({ type: "cancel" })}
      />
    );
  }

  if (state.step === "review") {
    return (
      <ReviewScreen
        shots={state.shots}
        onRetake={(index) => dispatch({ type: "retake", index })}
        onRetakeAll={() => dispatch({ type: "retakeAll" })}
        onBuild={() => dispatch({ type: "toResult" })}
      />
    );
  }

  return (
    <ResultScreen
      shots={state.shots}
      theme={state.theme}
      onThemeChange={(theme) => dispatch({ type: "setTheme", theme })}
      onNewSession={() => dispatch({ type: "newSession" })}
    />
  );
}
