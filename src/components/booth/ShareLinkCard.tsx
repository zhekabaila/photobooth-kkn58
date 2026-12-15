"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { Check, Copy, QrCode, Share2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { canvasToPngBlob } from "@/lib/download";
import { newStripId, STRIP_TTL_MS } from "@/lib/strip-id";
import { stripUploadFile } from "@/lib/strip-upload";

const EXPIRY = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ShareInfo = {
  id: string;
  url: string;
  filename?: string;
  expiresAt: number;
};

type ShareMode = {
  mode: "cloudinary" | "local";
  maxBytes: number;
  /** Alamat yang bisa dibuka HP; `localhost` sudah diganti IP LAN. */
  origin: string;
};

/** Server memberi tahu mode penyimpanan: Cloudinary (Vercel) atau SQLite (laptop). */
async function shareMode(): Promise<ShareMode> {
  const response = await fetch("/api/share", { cache: "no-store" });
  if (!response.ok) throw new Error("Penyimpanan share tidak bisa dihubungi.");
  return (await response.json()) as ShareMode;
}

type SignedUpload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  public_id: string;
  signature: string;
};

/** Minta tanda tangan unggah; PNG-nya sendiri diunggah browser ke Cloudinary. */
async function signUpload(id: string): Promise<SignedUpload> {
  const response = await fetch("/api/share/sign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : "Gagal menyiapkan unggahan.";
    throw new Error(message);
  }
  return data as SignedUpload;
}

type NativeShare = {
  busy: boolean;
  run: () => void;
};

type Props = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  disabled: boolean;
  /** Bagikan file lewat Web Share, kalau browser mendukung. */
  native: NativeShare | null;
  /** Dipakai layar induk untuk menahan auto reset selama QR tampil. */
  onSharedChange: (active: boolean) => void;
};

/**
 * Buat link 24 jam + QR. Strip baru diunggah ke server lokal saat tombol
 * ditekan, jadi sesi yang tidak dibagikan tidak pernah menyentuh disk.
 */
export function ShareLinkCard({
  canvasRef,
  disabled,
  native,
  onSharedChange,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<ShareInfo | null>(null);
  /** Cloudinary (Vercel) tetap hidup tanpa laptop; SQLite cuma selama `npm start`. */
  const [mode, setMode] = useState<ShareMode["mode"] | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const showQr = useCallback(
    (show: boolean) => {
      setQrOpen(show);
      onSharedChange(show);
    },
    [onSharedChange],
  );

  // Selama QR tampil: Esc menutup QR saja (bukan membatalkan sesi), dan Tab
  // berputar di dalam dialog.
  useEffect(() => {
    if (!qrOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        showQr(false);
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [qrOpen, showQr]);

  async function create() {
    const canvas = canvasRef.current;
    if (!canvas || busyRef.current || disabled) return;

    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {
      const { mode, maxBytes, origin } = await shareMode();
      setMode(mode);

      if (mode === "cloudinary") {
        // Vercel: file diunggah browser langsung ke Cloudinary, jadi tidak kena
        // batas body function (±4,5 MB) dan tidak mampir ke server kita.
        // PNG 12 MB ditolak Cloudinary (maks 10 MB), jadi dikompres dulu di sini.
        const expiresAt = Date.now() + STRIP_TTL_MS;
        const id = newStripId(expiresAt);
        const upload = await stripUploadFile(canvas, maxBytes);
        const signed = await signUpload(id);

        const form = new FormData();
        form.set("file", upload.blob, `${id}.${upload.ext}`);
        form.set("api_key", signed.apiKey);
        form.set("timestamp", String(signed.timestamp));
        form.set("folder", signed.folder);
        form.set("public_id", signed.public_id);
        form.set("signature", signed.signature);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
          { method: "POST", body: form },
        );

        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          throw new Error(
            data?.error?.message ?? "Gagal mengunggah foto ke Cloudinary.",
          );
        }

        setInfo({
          id,
          url: `${origin}/s/${id}`,
          expiresAt,
        });
      } else {
        const blob = await canvasToPngBlob(canvas);
        if (blob.size > maxBytes) {
          throw new Error("Foto terlalu besar untuk dibagikan.");
        }

        const response = await fetch("/api/share", {
          method: "POST",
          headers: { "content-type": "image/png" },
          body: blob,
        });

        const data: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const message =
            data && typeof data === "object" && "error" in data
              ? String((data as { error: unknown }).error)
              : "Gagal membuat link.";
          throw new Error(message);
        }

        setInfo(data as ShareInfo);
      }

      setCopied(false);
      showQr(true);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Gagal membuat link.",
      );
      setInfo(null);
      showQr(false);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function copy() {
    if (!info) return;
    try {
      await navigator.clipboard.writeText(info.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Tidak bisa menyalin otomatis. Salin manual dari teks link.");
    }
  }

  return (
    <>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <QrCode aria-hidden className="size-5" />
          <p className="font-display text-lg font-extrabold">Bagikan ke HP</p>
        </div>

        {info ? (
          <>
            <p className="text-sm">
              Link aktif sampai <strong>{EXPIRY.format(info.expiresAt)}</strong>.
              Peserta scan QR, lalu unduh sendiri.
            </p>
            <code className="rounded-btn border-[3px] border-ink bg-paper px-3 py-2 text-xs break-all">
              {info.url}
            </code>
            <div className="flex flex-wrap gap-2">
              <Button variant="sun" size="md" onClick={() => showQr(true)}>
                Tampilkan QR
              </Button>
              <Button size="sm" variant="paper" onClick={() => void copy()}>
                {copied ? (
                  <Check aria-hidden className="size-4" />
                ) : (
                  <Copy aria-hidden className="size-4" />
                )}
                {copied ? "Tersalin" : "Salin link"}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm">
              Buat link 24 jam, lalu tunjukkan QR-nya ke peserta.
            </p>
            <Button
              variant="sun"
              size="lg"
              block
              loading={busy}
              disabled={disabled}
              onClick={() => void create()}
            >
              Buat link & QR
            </Button>
          </>
        )}

        {native ? (
          <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-ink/20 pt-3">
            <p className="text-sm">Atau kirim filenya lewat aplikasi lain.</p>
            <Button
              size="sm"
              variant="paper"
              loading={native.busy}
              disabled={disabled}
              onClick={native.run}
            >
              {native.busy ? null : <Share2 aria-hidden className="size-4" />}
              Bagikan file
            </Button>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm font-bold">
            {error}
          </p>
        ) : null}
      </Card>

      {info && qrOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-title"
          className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4"
          onClick={() => showQr(false)}
        >
          <div ref={dialogRef} className="contents">
            <Card
              className="flex max-h-full w-full max-w-md flex-col items-center gap-3 overflow-y-auto p-5"
              onClick={(event) => event.stopPropagation()}
            >
              <p id="qr-title" className="font-display text-xl font-extrabold">
                Scan QR untuk unduh
              </p>

              <div className="w-full max-w-[min(60vw,44vh)] rounded-card border-[3px] border-ink bg-paper p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/share/${info.id}/qr`}
                  alt="QR code untuk membuka strip di HP"
                  width={512}
                  height={512}
                  className="block h-auto w-full"
                />
              </div>

              <p className="text-center text-sm">
                Berlaku sampai <strong>{EXPIRY.format(info.expiresAt)}</strong>.{" "}
                {mode === "cloudinary"
                  ? "Foto disimpan 24 jam di Cloudinary, jadi link tetap jalan walau laptop dimatikan."
                  : "Link hanya jalan selama laptop ini menyala."}
              </p>

              <code className="w-full rounded-btn border-[3px] border-ink bg-paper px-3 py-2 text-center text-xs break-all">
                {info.url}
              </code>

              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="paper" size="md" onClick={() => void copy()}>
                  {copied ? (
                    <Check aria-hidden className="size-4" />
                  ) : (
                    <Copy aria-hidden className="size-4" />
                  )}
                  {copied ? "Tersalin" : "Salin link"}
                </Button>
                <Button size="md" autoFocus onClick={() => showQr(false)}>
                  Tutup
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </>
  );
}
