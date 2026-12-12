# Photobooth KKN 58

Photo strip 4 foto untuk booth sosialisasi KKN Kelompok 58, Desa Sindangraja.
Seluruh proses foto berjalan di browser. Server kecil di laptop yang sama hanya
dipakai untuk fitur **bagikan 24 jam** (link + QR), tanpa login dan analytics.

## Hari acara (5 langkah)

```bash
npm install      # sekali saja, boleh H-1
npm run build
npm start        # biarkan terminal ini tetap terbuka
```

1. Buka **Google Chrome** ke `http://localhost:3000`.
2. Klik ikon **layar penuh** di pojok kanan atas, atau tekan `F11`.
3. Klik **Mulai foto** → izinkan akses kamera saat Chrome bertanya.
4. Biarkan peserta memakai booth. Strip tersimpan lewat tombol **Unduh foto**
   (masuk ke folder `Downloads`) atau **Bagikan**.
5. Selesai: tutup Chrome, tekan `Ctrl+C` di terminal.

## Alur booth

Layar kamera hanya berisi pengaturan yang perlu sebelum foto: timer (3/5 detik),
mirror, dan mode potret. Tema frame dipilih **setelah** foto selesai, di layar
strip.

1. Atur timer/mirror bila perlu, lalu **Mulai foto**.
2. 4 foto otomatis, lalu **Cek fotonya** (bisa ulangi per foto).
3. **Buat strip** → pilih tema (Hijau/Kuning/Pink, strip langsung berubah) →
   **Unduh foto** / **Bagikan** / **Buat link & QR** → **Sesi baru**.

**Bagikan lewat QR:** tombol **Buat link & QR** mengunggah strip ke server lokal
dan menampilkan QR + link. Peserta scan pakai HP (Wi-Fi yang sama), buka
`http://<IP-laptop>:3000/s/...`, lalu tekan **Unduh foto**. Link berlaku 24 jam;
setelah itu foto dihapus otomatis. QR tidak tampil kalau tidak ditekan — strip
yang tidak dibagikan tidak pernah menyentuh disk.

**Dua mode penyimpanan:**

- **Laptop (default):** SQLite di `data/photobooth.db`. Cukup `npm start`;
  link hidup selama server jalan dan HP ada di Wi-Fi yang sama.
- **Vercel:** kalau `BLOB_READ_WRITE_TOKEN` diisi, browser mengunggah PNG
  langsung ke Vercel Blob (`@vercel/blob`). Link tetap hidup 24 jam walau laptop
  mati, dan peserta bisa membukanya dari jaringan mana pun.

**Mode potret:** nyalakan kalau tiap peserta mau atur gayanya sendiri. Setelah
satu foto, hitung mundur berhenti; tekan **Lanjut foto 2** (atau `Spasi`) untuk
mulai foto berikutnya.

- `Spasi` = aksi utama di layar mana pun, `Esc` = batal sesi.
- Diam 90 detik di layar hasil → otomatis balik ke awal (ada peringatan 10 detik).

## Penting

- Kamera hanya jalan di `localhost` atau HTTPS. Booth selalu dibuka di
  `http://localhost:3000` di laptop. Link QR memakai IP LAN laptop dan tidak
  butuh kamera, jadi tetap bisa dibuka dari HP.
- Kecuali tombol **Buat link & QR**, aplikasi **tidak memanggil server mana pun**
  dan font ikut dibundel. Wi-Fi mati tidak masalah untuk memotret dan mengunduh.
- Strip yang dibagikan tersimpan di `data/photobooth.db` (SQLite) dan dihapus
  otomatis setelah 24 jam. Link hanya hidup selama `npm start` masih berjalan.
  Kalau aplikasi di-deploy ke Vercel dengan `BLOB_READ_WRITE_TOKEN`, strip
  disimpan di Vercel Blob (diunggah langsung dari browser) dan link tetap hidup
  walau laptop dimatikan.
- Link butuh Wi-Fi yang sama. Jaringan tamu yang memisahkan perangkat (client
  isolation) akan memblokir HP membuka IP laptop.
- Operasikan dengan Node.js >= 24 (memakai `node:sqlite` bawaan).
- Pakai Chrome/Edge terbaru. Tombol **Bagikan** hanya muncul kalau browser
  mendukung berbagi file.
- Laptop dicas, mode sleep dimatikan, dan tutup aplikasi lain yang memakai kamera
  (Zoom, Teams, Camera).

## Pemeriksaan

```bash
npx eslint .
npx tsc --noEmit
npm run build
```

## Deploy ke Vercel

Vercel tidak punya disk permanen, jadi fitur bagikan otomatis pindah ke Vercel Blob:

1. Buka project di dashboard Vercel → **Storage** → **Create** → **Blob**.
2. Hubungkan store itu ke project (Environment: Production + Preview).
   Vercel mengisi `BLOB_READ_WRITE_TOKEN` sendiri — tidak perlu copy manual.
3. **Redeploy**. Tanpa token, build tetap lolos, tapi tombol **Buat link & QR**
   membalas "Penyimpanan share belum disiapkan" (503).

Strip disimpan sebagai `strips/<id>.png` dan kedaluwarsa 24 jam seperti mode
lokal: `expires_at` ditanam di dalam nama file, jadi pembersihan tidak butuh
database tambahan. Store Blob harus **public** (default) karena gambar dan QR
dibaca langsung lewat URL.

## Dokumentasi

- `docs/PRD.md` — fitur dan alur
- `docs/ARCHITECTURE.md` — struktur dan rendering
- `docs/DESIGN.md` — token, komponen, frame
- `docs/TASKS.md` — urutan kerja
