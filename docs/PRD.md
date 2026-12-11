# PRD

## Tujuan
Booth yang membuat sosialisasi masuk Unsil tidak membosankan. Satu sesi selesai < 90 detik.

## Alur
`start → capture (4x) → review → result → start`

| Layar | Isi |
|---|---|
| start | Logo, "KKN 58 Photobooth", pilih timer (3/5 detik), pilih tema frame, tombol **Mulai foto** |
| capture | Preview kamera rasio slot, hitung mundur besar, "Foto 2 dari 4", thumbnail, flash putih |
| review | 4 foto, **Ulangi** per foto, **Ulangi semua**, **Buat strip** |
| result | Preview strip, **Unduh foto**, **Bagikan**, **Sesi baru** |

Jeda antar foto 1,5 detik, lalu hitung mundur otomatis.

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

## Di luar scope
Backend, galeri, QR download, cetak otomatis, GIF/video, filter AI.
