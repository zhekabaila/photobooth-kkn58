# TASKS

## 0. Setup
- [x] `npx create-next-app@latest app --ts --tailwind --eslint --app --src-dir`
- [x] Pindahkan isi `app/` ke root. Bila scaffold membuat `AGENTS.md`, gabungkan (pertahankan blok Next.js)
- [x] `npm i lucide-react`
- [x] Taruh logo di `public/logo-kkn58.png` (PNG transparan, min 800×800)

## 1. P0
- [x] Config (event, frame, themes) dan token CSS
- [x] `renderStrip` dengan foto dummy, cocokkan posisi dengan referensi
- [x] `useCamera` + penanganan error
- [x] Reducer, countdown, capture 4 foto
- [x] Review + ulang per foto
- [x] Result + unduh + sesi baru

## 2. P1
- [x] 3 tema frame (Hijau default, Kuning, Pink)
- [x] Tombol Bagikan via Web Share API
- [x] Tombol fullscreen
- [x] Shortcut: Spasi aksi utama, Esc batal sesi
- [x] Auto reset 90 detik diam di result + peringatan 10 detik
- [x] Opsi timer, mirror, mode potret menyatu dengan layar kamera
- [x] Tema frame dipilih di layar strip (pratinjau langsung, tanpa kedip)
- [x] Mode potret: tiap foto ditekan dulu, tidak jalan sendiri

## Selesai bila
- [x] lint, `tsc --noEmit`, build lolos
- [x] 10 sesi berturut-turut tanpa reload atau error
- [x] PNG 2000×6000, foto tidak gepeng, sama dengan preview
- [x] Tetap jalan dengan Wi-Fi mati

## Checklist hari acara
- [ ] Laptop dicas, mode sleep dimatikan
- [ ] Izin kamera sudah diberikan, browser fullscreen
- [ ] Wajah terang, cahaya dari depan; tandai posisi berdiri di lantai
- [ ] Siapkan cara kirim foto (AirDrop / WhatsApp)
- [ ] Hapus folder unduhan setelah acara
