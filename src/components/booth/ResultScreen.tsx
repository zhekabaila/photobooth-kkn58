"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FullscreenButton } from "@/components/ui/FullscreenButton";
import { ShareLinkCard } from "@/components/booth/ShareLinkCard";
import { CANVAS } from "@/config/frame";
import { THEMES, THEME_IDS, type ThemeId } from "@/config/themes";
import { downloadStrip } from "@/lib/download";
import { loadStripAssets, renderStrip } from "@/lib/render-strip";
import { canShareStrip, shareStrip } from "@/lib/share";
import { usePrimaryShortcut } from "@/hooks/usePrimaryShortcut";
import { useIdleReset } from "@/hooks/useIdleReset";

type Status = "memuat" | "siap" | "gagal";

/** Diam di layar ini selama 90 detik → sesi baru, dengan peringatan 10 detik. */
const RESET_SECONDS = 90;
const WARN_SECONDS = 10;

const subscribeNothing = () => () => {};

const THEME_VARIANT: Record<ThemeId, "primary" | "sun" | "pink"> = {
  hijau: "primary",
  kuning: "sun",
  pink: "pink",
};

type Props = {
  shots: (ImageBitmap | null)[];
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onNewSession: () => void;
};

export function ResultScreen({
  shots,
  theme,
  onThemeChange,
  onNewSession,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /**
   * Strip digambar dulu di canvas luar layar, baru ditukar ke pratinjau.
   * Jadi pratinjau tidak pernah tampil setengah jadi saat tema diganti.
   */
  const bufferRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<Status>("memuat");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  /** QR untuk tema apa yang sedang tampil; tema lain otomatis dianggap tertutup. */
  const [linkTheme, setLinkTheme] = useState<ThemeId | null>(null);
  const linkOpen = linkTheme === theme;
  /** Kunci unduhan: klik berulang tidak boleh membuat dua file. */
  const downloadingRef = useRef(false);
  const sharingRef = useRef(false);
  /** Dihitung di klien; server selalu false agar hidrasi aman. */
  const shareReady = useSyncExternalStore(
    subscribeNothing,
    canShareStrip,
    () => false,
  );

  // Spasi = unduh strip.
  usePrimaryShortcut(status === "siap" ? handleDownload : null);

  // 90 detik tanpa aktivitas → sesi baru. Ditahan selama QR tampil.
  const { remaining, stay } = useIdleReset(
    RESET_SECONDS,
    onNewSession,
    linkOpen,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let cancelled = false;

    (async () => {
      try {
        const assets = await loadStripAssets();
        const buffer = bufferRef.current ?? document.createElement("canvas");
        bufferRef.current = buffer;
        buffer.width = CANVAS.width;
        buffer.height = CANVAS.height;

        const bufferCtx = buffer.getContext("2d");
        if (!bufferCtx) throw new Error("Canvas tidak tersedia.");

        await renderStrip(bufferCtx, shots, theme, assets);
        if (cancelled) return;

        ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
        ctx.drawImage(buffer, 0, 0);
        setError(null);
        setStatus("siap");
      } catch (caught) {
        if (cancelled) return;
        setError(
          caught instanceof Error ? caught.message : "Gagal menggambar strip.",
        );
        setStatus("gagal");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shots, theme]);

  // Lepas canvas cadangan saat layar ini ditutup.
  useEffect(() => {
    return () => {
      const buffer = bufferRef.current;
      if (buffer) {
        buffer.width = 0;
        buffer.height = 0;
        bufferRef.current = null;
      }
    };
  }, []);

  async function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas || status !== "siap" || downloadingRef.current) return;

    downloadingRef.current = true;
    setSaving(true);
    try {
      await downloadStrip(canvas);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal mengunduh.");
    } finally {
      downloadingRef.current = false;
      setSaving(false);
    }
  }

  async function handleShare() {
    const canvas = canvasRef.current;
    if (!canvas || status !== "siap" || sharingRef.current) return;

    sharingRef.current = true;
    setSharing(true);
    try {
      await shareStrip(canvas);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membagikan.");
    } finally {
      sharingRef.current = false;
      setSharing(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-3 p-4 md:gap-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold md:text-3xl">
            Strip kamu sudah jadi
          </h1>
          <p className="text-sm">
            PNG {CANVAS.width}×{CANVAS.height}. Unduh ke laptop, atau bagikan
            lewat QR.
          </p>
        </div>
        <FullscreenButton />
      </header>

      <div className="flex flex-1 flex-col items-center gap-3 md:flex-row md:items-center md:justify-center md:gap-8">
        <div className="relative shrink-0">
          <canvas
            ref={canvasRef}
            width={CANVAS.width}
            height={CANVAS.height}
            aria-label="Pratinjau strip"
            className="block h-[min(38vh,780px)] w-auto max-w-full border-[3px] border-ink bg-paper shadow-hard md:h-[min(70vh,780px)]"
          />
          {status === "memuat" ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-paper/70">
              <span className="rounded-full border-[3px] border-ink bg-paper px-5 py-2 font-bold text-ink">
                Menyiapkan strip…
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex w-full max-w-sm flex-col gap-3">
          <Card className="flex flex-col gap-2 p-4">
            <p className="font-display text-lg font-extrabold">Tema frame</p>
            <div
              role="group"
              aria-label="Tema frame"
              className="flex flex-wrap gap-2"
            >
              {THEME_IDS.map((id) => {
                const selected = theme === id;
                return (
                  <Button
                    key={id}
                    size="sm"
                    variant={selected ? THEME_VARIANT[id] : "paper"}
                    aria-pressed={selected}
                    onClick={() => onThemeChange(id)}
                  >
                    {selected ? <Check aria-hidden className="size-4" /> : null}
                    {THEMES[id].label}
                  </Button>
                );
              })}
            </div>
            <p className="text-sm">Ganti tema, strip langsung ikut berubah.</p>
          </Card>

          <ShareLinkCard
            key={theme}
            canvasRef={canvasRef}
            disabled={status !== "siap"}
            onSharedChange={(active) => setLinkTheme(active ? theme : null)}
          />

          <div className="flex flex-wrap gap-2 md:flex-col">
            <Button
              size="lg"
              className="md:w-full"
              onClick={handleDownload}
              loading={saving}
              disabled={status !== "siap"}
            >
              Unduh foto
            </Button>
            {shareReady ? (
              <Button
                variant="coral"
                size="lg"
                className="md:w-full"
                onClick={handleShare}
                loading={sharing}
                disabled={status !== "siap"}
              >
                {sharing ? null : <Share2 aria-hidden className="size-5" />}
                Bagikan
              </Button>
            ) : null}
            <Button
              variant="paper"
              size="lg"
              className="w-full"
              onClick={onNewSession}
            >
              Sesi baru
            </Button>
          </div>

          {status === "gagal" && error ? (
            <Card className="flex flex-col gap-2 p-4" tone="pink">
              <p className="font-display text-lg font-extrabold">
                Strip gagal dibuat
              </p>
              <p className="text-sm">{error}</p>
            </Card>
          ) : null}

          {status === "siap" && error ? (
            <p role="alert" className="text-sm font-bold">
              {error}
            </p>
          ) : null}

          {!linkOpen && remaining <= WARN_SECONDS ? (
            <Card
              tone="sun"
              role="status"
              aria-live="polite"
              className="flex flex-col gap-2 px-4 py-3"
            >
              <p className="font-display text-lg font-extrabold">
                Sesi baru dalam {remaining} detik
              </p>
              <p className="text-sm">Gerakkan mouse untuk tetap di sini.</p>
              <Button variant="paper" size="sm" onClick={stay}>
                Tahan dulu
              </Button>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
