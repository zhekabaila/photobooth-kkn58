# PRD

## Tujuan
Booth yang membuat sosialisasi masuk Unsil tidak membosankan. Satu sesi selesai < 90 detik.

## Alur
`capture (4x) → review → result → capture`

| Layar | Isi |
|---|---|
| capture | Logo, "KKN 58 Photobooth", preview kamera rasio slot, hitung mundur besar, "Foto 2 dari 4", thumbnail, flash putih, tombol **Mulai foto** / **Lanjut foto N**, panel timer (3/5 detik), mirror, dan mode potret |
| review | 4 foto, **Ulangi** per foto, **Ulangi semua**, **Buat strip** |
| result | Preview strip, pilih tema frame (Hijau/Kuning/Pink) dengan pratinjau langsung, **Unduh foto**, **Bagikan**, **Buat link & QR**, **Sesi baru** |

Tidak ada layar pembuka: kamera langsung hidup dan semua pengaturan ada di layar
capture. Foto pertama menunggu tombol **Mulai foto**. Jeda antar foto 1,5 detik,
lalu hitung mundur otomatis.

**Mode potret:** bila aktif, tiap foto menunggu tombol **Lanjut foto N** (atau
Spasi) sebelum hitung mundur. Ulangi satu foto tetap jalan otomatis.

## P0 (wajib)
- Izin kamera, pilih perangkat kamera bila lebih dari satu
- 4 foto otomatis, ulang per foto
- Strip PNG 2000×6000, nama `kkn58-YYYYMMDD-HHmmss.png`
- Toggle mirror (default aktif, preview dan hasil selalu sama)
- Pesan error: izin ditolak, kamera tidak ada, kamera dipakai aplikasi lain, bukan HTTPS/localhost
- Sesi baru menghapus semua foto

## P1
- 3 tema frame: Hijau (default), Kuning, Pink
- Tombol **Bagikan** via Web Share API (`navigator.canShare({ files })`); sembunyikan bila tidak didukung
- Shortcut: Spasi = aksi utama, Esc = batal sesi
- Tombol fullscreen
- Auto reset setelah 90 detik diam di layar result (peringatan 10 detik)
- Opsi timer, mirror, dan mode potret menyatu di layar capture
- Tema frame dipilih di layar result; strip digambar ulang tanpa kedip (canvas cadangan)
- Mode potret: tiap foto ditekan dulu, tidak jalan sendiri
- **Buat link & QR**: strip diunggah ke server lokal, peserta scan QR dan unduh
  sendiri dari HP; link berlaku 24 jam lalu data dihapus otomatis
- QR ditahan: auto reset 90 detik berhenti selama QR tampil

## Di luar scope
Login, analitik, galeri permanen, cetak otomatis, GIF/video, filter AI.
