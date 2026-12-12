"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

export type CameraMessage = { title: string; detail: string };

export type CameraStatus = "idle" | "starting" | "ready" | "error";

const CONSTRAINTS: MediaTrackConstraints = {
  width: { ideal: 1920 },
  height: { ideal: 1080 },
};

function toMessage(caught: unknown): CameraMessage {
  const name = caught instanceof DOMException ? caught.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return {
        title: "Izin kamera ditolak",
        detail:
          "Klik ikon kamera di address bar, pilih Izinkan, lalu tekan Coba lagi.",
      };
    case "NotFoundError":
    case "OverconstrainedError":
      return {
        title: "Kamera tidak ditemukan",
        detail: "Tidak ada kamera yang bisa dipakai. Colok kamera lalu coba lagi.",
      };
    case "NotReadableError":
    case "AbortError":
      return {
        title: "Kamera sedang dipakai aplikasi lain",
        detail: "Tutup Zoom, Meet, atau aplikasi kamera lain, lalu coba lagi.",
      };
    default:
      return {
        title: "Kamera gagal dibuka",
        detail: "Coba lagi. Kalau tetap gagal, muat ulang halaman.",
      };
  }
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

function waitForMetadata(video: HTMLVideoElement) {
  if (video.videoWidth > 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    let timer = 0;
    const done = () => {
      video.removeEventListener("loadedmetadata", done);
      if (timer) window.clearTimeout(timer);
      resolve();
    };
    video.addEventListener("loadedmetadata", done);
    timer = window.setTimeout(done, 3000);
  });
}

/**
 * Buka kamera selama `active` bernilai true.
 * Track dimatikan saat nonaktif atau unmount, termasuk bila permintaan
 * getUserMedia selesai setelah komponen dilepas.
 */
export function useCamera(
  active: boolean,
  videoRef: RefObject<HTMLVideoElement | null>,
) {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraMessage | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);

  /** Matikan satu stream dan lepaskan dari elemen video. */
  const release = useCallback(
    (stream: MediaStream | null) => {
      if (!stream) return;
      stopStream(stream);
      if (streamRef.current === stream) streamRef.current = null;
      const video = videoRef.current;
      if (video && video.srcObject === stream) video.srcObject = null;
    },
    [videoRef],
  );

  const stop = useCallback(() => {
    release(streamRef.current);
    // jaga-jaga bila srcObject terpasang tanpa tercatat di streamRef
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [release, videoRef]);

  const open = useCallback(
    async (targetId?: string | null) => {
      const request = ++requestRef.current;
      const wantedId = targetId || null;

      if (typeof navigator === "undefined" || !navigator.mediaDevices) {
        setError({
          title: "Kamera butuh HTTPS atau localhost",
          detail:
            "Buka lewat http://localhost:3000, bukan alamat IP seperti 192.168.x.x.",
        });
        setStatus("error");
        return;
      }

      setError(null);
      setStatus("starting");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: wantedId
            ? { ...CONSTRAINTS, deviceId: { exact: wantedId } }
            : CONSTRAINTS,
        });

        // permintaan yang lebih baru (atau unmount) sudah jalan, buang yang ini
        if (request !== requestRef.current) {
          stopStream(stream);
          return;
        }

        stop();
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          try {
            await video.play();
          } catch {
            // autoplay bisa ditolak; video tetap tampil setelah interaksi
          }
          await waitForMetadata(video);
        }

        // dibatalkan saat menunggu metadata: stream sudah hidup, matikan di sini
        if (request !== requestRef.current) {
          release(stream);
          return;
        }

        const list = await navigator.mediaDevices.enumerateDevices();

        if (request !== requestRef.current) {
          release(stream);
          return;
        }

        // kamera dicabut atau diambil aplikasi lain
        const track = stream.getVideoTracks()[0];
        track?.addEventListener("ended", () => {
          if (request !== requestRef.current) return;
          requestRef.current += 1;
          release(stream);
          setError({
            title: "Kamera berhenti",
            detail:
              "Kamera terputus atau dipakai aplikasi lain. Tekan Coba lagi.",
          });
          setStatus("error");
        });

        setDevices(list.filter((device) => device.kind === "videoinput"));
        setDeviceId(track?.getSettings().deviceId ?? wantedId ?? null);
        setStatus("ready");
      } catch (caught) {
        if (request !== requestRef.current) return;
        stop();
        setError(toMessage(caught));
        setStatus("error");
      }
    },
    [release, stop, videoRef],
  );

  useEffect(() => {
    if (!active) {
      stop();
      return;
    }

    // buka di tick berikutnya agar tidak setState di dalam badan effect
    const kickoff = window.setTimeout(() => {
      void open();
    }, 0);

    return () => {
      window.clearTimeout(kickoff);
      requestRef.current += 1;
      stop();
    };
  }, [active, open, stop]);

  const selectDevice = useCallback(
    (id: string) => {
      if (!id || id === deviceId) return;
      void open(id);
    },
    [deviceId, open],
  );

  const retry = useCallback(() => {
    void open(deviceId);
  }, [deviceId, open]);

  return { status, error, devices, deviceId, selectDevice, retry };
}
