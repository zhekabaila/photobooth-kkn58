# ARCHITECTURE

Satu route (`/`), seluruhnya berjalan di browser. State di memori (`useReducer`).

```
src/
  app/           layout.tsx (font, metadata), page.tsx, globals.css
  components/
    booth/       Booth.tsx, BoothSettings, CaptureScreen, ReviewScreen, ResultScreen
    ui/          Button, Card, Sticker, Toggle
  hooks/         useCamera.ts, useCountdown.ts
  lib/           booth-reducer.ts, capture.ts, render-strip.ts, download.ts
  config/        event.ts, frame.ts, themes.ts
public/          logo-kkn58.png
```

## State
```ts
type Step = "capture" | "review" | "result";
type State = {
  step: Step;
  shots: (ImageBitmap | null)[]; // panjang 4
  activeSlot: number;            // slot yang sedang difoto
  retakeOnly: boolean;           // true: kembali ke review setelah 1 foto
  timer: 3 | 5;
  mirror: boolean;
  theme: "hijau" | "kuning" | "pink";
  portrait: boolean;             // tiap foto menunggu tombol Lanjut
  round: number;                 // naik saat sesi dibatalkan/diulang
};
```

## Kamera (`useCamera`)
- `getUserMedia({ audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 }, deviceId } })`
- `<video autoPlay playsInline muted>`
- `enumerateDevices()` setelah izin diberikan (agar label muncul)
- Petakan `NotAllowedError`, `NotFoundError`, `NotReadableError` ke pesan yang jelas

## Capture
Center-crop frame video ke rasio **1680:956**, mirror bila aktif, simpan sebagai `ImageBitmap`.
Preview memakai `aspect-ratio: 1680/956` + `object-fit: cover` agar WYSIWYG.

## Konstanta frame (`config/frame.ts`)
```ts
export const CANVAS = { width: 2000, height: 6000 };
export const SLOT = { x: 136, width: 1680, height: 956 };
export const SLOT_Y = [340, 1592, 2844, 4084];
```

## `renderStrip(ctx, shots, theme, assets)`
Urutan gambar: background + pola → badan jendela → foto → bingkai dan title bar → stiker → footer.
Sebelum menggambar:
- `await document.fonts.load(...)`. Nama font `next/font` di-hash, ambil dari `font.style.fontFamily`.
- Muat logo dengan `img.decode()`. Bila gagal, gambar lingkaran placeholder "KKN 58".

## Ekspor
`canvas.toBlob("image/png")`, bukan `toDataURL`. Unduh lewat `<a download>`.

## Ganti tema di layar hasil
`renderStrip` digambar dulu ke canvas cadangan (2000×6000), lalu `drawImage` ke
canvas pratinjau. Jadi pratinjau tidak pernah tampil setengah jadi, dan unduh/bagi
selalu memakai strip yang sudah lengkap. Canvas cadangan dilepas saat unmount
(`width = height = 0`).

## Konfigurasi (`config/event.ts`)
```ts
export const EVENT = {
  group: "KKN Kelompok 58",
  short: "KKN 58",
  village: "Desa Sindangraja",
  university: "Universitas Siliwangi",
  occasion: "Sosialisasi & Promosi Unsil",
  school: "SMA Islam Miftahul Qur'an",
  date: "12 Desember 2026",
  tagline: "Sampai jumpa di Unsil!",
};
```

## Menjalankan di acara
`npm run build && npm start`, buka `http://localhost:3000`. Tidak butuh internet setelah build.
Kamera hanya jalan di `localhost` atau HTTPS; membuka lewat IP LAN (`http://192.168.x.x`) akan gagal.
