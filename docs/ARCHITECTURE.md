# ARCHITECTURE

Satu halaman booth (`/`) yang berjalan di browser, plus satu halaman penerima
(`/s/<id>`) untuk link bagikan 24 jam. State booth di memori (`useReducer`).

```
src/
  app/
    page.tsx            booth
    s/[id]/page.tsx     halaman strip untuk HP peserta
    api/share/route.ts  GET mode penyimpanan, POST simpan strip (SQLite)
    api/share/upload/   POST token unggah langsung ke Vercel Blob
    api/share/[id]/     GET PNG (+ ?download=1), GET qr
  components/
    booth/       Booth.tsx, BoothSettings, CaptureScreen, ReviewScreen, ResultScreen, ShareLinkCard
    ui/          Button, Card, Sticker, Toggle
  hooks/         useCamera.ts, useCountdown.ts, useIdleReset.ts
  lib/           booth-reducer.ts, capture.ts, render-strip.ts, download.ts, share.ts,
                 strip-id.ts (aturan id & TTL, aman di browser)
  lib/server/    strip-store.ts (SQLite / Vercel Blob), public-origin.ts (IP LAN)
  config/        event.ts, frame.ts, themes.ts
public/          logo-kkn58.png
data/            photobooth.db (dibuat saat dipakai, tidak di-commit)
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

## Bagikan 24 jam (`/api/share`, `/s/<id>`)
Dua mode penyimpanan, dipilih otomatis dari environment:

| Mode | Aktif saat | Isi strip | Umur link |
| --- | --- | --- | --- |
| `local` | tidak ada `BLOB_READ_WRITE_TOKEN` | SQLite `data/photobooth.db` | selama `npm start` jalan |
| `blob` | `BLOB_READ_WRITE_TOKEN` ada (Vercel) | Vercel Blob `strips/<id>.png` | penuh 24 jam, walau laptop mati |

Alur:

1. `ResultScreen` → **Buat link & QR** memanggil `GET /api/share` untuk tahu
   `{ mode, maxBytes, origin }`, lalu membuat PNG dari canvas pratinjau.
   `origin` = alamat yang bisa dibuka HP (`localhost` diganti IP LAN).
2. **Mode `local`:** `POST /api/share` dengan body PNG mentah. Server menyimpan
   ke SQLite dan mengembalikan `{ id, url, filename, expiresAt }`.
3. **Mode `blob`:** browser membuat `id` (`newStripId`) dan mengunggah langsung
   ke Blob lewat `upload()` dari `@vercel/blob/client`. `/api/share/upload`
   memvalidasi nama file, rentang `expiresAt` (±1 jam dari sekarang + 24 jam),
   tipe `image/png`, dan ukuran maksimum sebelum token unggah diberikan.
4. `GET /api/share/<id>` mengirim PNG (`?download=1` menambah
   `Content-Disposition: attachment`). `GET /api/share/<id>/qr` mengirim QR SVG
   (`qrcode`) berisi URL strip.
5. Penerima membuka `/s/<id>`: server component mengecek metadata, menampilkan
   strip, tombol **Unduh foto**, dan jam kedaluwarsa.

Detail yang perlu dijaga:
- `id` = `<expiresAt base36>-<acak base64url>`; umur link bisa dibaca dari id
  tanpa tabel metadata, dan id tidak bisa ditebak/di-list.
- TTL dijalankan malas (`purgeExpired`) setiap ada tulis/baca, tanpa cron.
- `publicOrigin()` mengganti `localhost` dengan IPv4 LAN (`192.168.x.x`, …) supaya
  link bisa dibuka HP. Interface virtual (utun/awdl/vmnet) diabaikan.
- Batas 24 MB; PNG 2000×6000 biasanya 3–8 MB. Mode Vercel wajib unggah langsung
  karena body function dibatasi ±4,5 MB.
- Dibutuhkan Node.js >= 24 (`node:sqlite`, masih flag experimental — peringatan
  di terminal aman diabaikan).
- QR hanya dibuat setelah tombol ditekan, jadi strip sesi biasa tidak menyentuh
  disk. Auto reset 90 detik dijeda selama QR tampil.

## Menjalankan di acara
`npm run build && npm start`, buka `http://localhost:3000`. Tidak butuh internet setelah build.
Kamera hanya jalan di `localhost` atau HTTPS; membuka lewat IP LAN (`http://192.168.x.x`) akan gagal.
`next start` sudah mendengarkan `0.0.0.0`, jadi link QR bisa dibuka HP di Wi-Fi yang sama.
