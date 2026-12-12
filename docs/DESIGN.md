# DESIGN — Neobrutalism ceria

Konsep: "jendela browser jadul" berisi foto, ditempeli stiker. Hijau KKN sebagai dasar, aksen cerah sebagai kejutan.

## Token
| Token | Hex | Pakai |
|---|---|---|
| primary | `#506339` | background frame, tombol utama (teks putih) |
| ink | `#14180F` | border, bayangan, teks |
| paper | `#F4F8E8` | background halaman |
| sun | `#FFD23F` | highlight, countdown |
| coral | `#FF7A45` | aksi ulangi, stiker |
| pink | `#FF90C2` | stiker, tema Pink |
| leaf | `#B7E36B` | sukses, pola titik |

Teks di atas sun, coral, pink, leaf selalu `ink`.

## Gaya
- Border 3px `ink`; bayangan keras `6px 6px 0 ink` tanpa blur
- Radius: tombol 12px, kartu 16px, stiker pill
- Font: Bricolage Grotesque 800 (judul), Inter 500/700 (isi), lewat `next/font`
- Spacing 4/8/12/16/24/32
- Stiker miring -6° sampai 6°

## Komponen
- **Button**: tinggi min 56px. Hover: geser -2px, bayangan 8px. Active: geser 6px, bayangan 0.
  Focus-visible: outline 4px `primary` + offset 3px (`sun` hanya 1.34:1 di atas `paper`, tidak lolos 3:1). Disabled: opacity .5. Loading: label "Memproses…". Ukuran `sm` (min 44px) untuk panel pengaturan.
- **Countdown**: angka sangat besar di atas video, lingkaran `sun` ber-border.
- Hormati `prefers-reduced-motion`; flash cukup sekali per foto.
- Layout utama untuk laptop landscape (1280×800) tanpa scroll; tetap rapi di 390px.
- Kontras teks minimal WCAG AA, semua aksi bisa lewat keyboard.

## Frame strip (2000×6000)
- Background `primary` + pola titik `leaf` opacity 25%
- 4 jendela: x=100, y=slotY-170, w=1800, h=1162, fill `paper`, border 12px, bayangan 24px
- Title bar 170px: 3 bulatan (coral, sun, leaf) di kiri, address bar berisi
  `sindangraja.kkn58`, `unsil.ac.id`, `kkn58.sindangraja`, `see-you-at-unsil`
  (hanya dekorasi teks)
- Foto digambar tepat di `SLOT`, border 8px
- Stiker (boleh menimpa slot maks 160px di pojok, jangan di tengah wajah):
  - atas: "Senyum dulu!" (sun)
  - antara foto 1–2, kiri: "< KKN 58 >" (coral)
  - antara foto 2–3, kanan: "Our Memories!" (paper)
  - antara foto 3–4, kiri: "Calon Mahasiswa Unsil" (pink)
- Footer (y 5100–6000):
  - logo di kotak x=130, y=5200, 520×520, `contain`
  - teks mulai x=720: "KKN 58" (240px), "Desa Sindangraja" (110px), "Universitas Siliwangi" (80px)
  - baris tengah y=5850: sekolah + tanggal (60px)
- Teks panjang: kecilkan font sampai muat (`measureText`), jangan terpotong

## Tema
Hijau: bg `primary`. Kuning: bg `sun`. Pink: bg `pink`. Pada Kuning dan Pink teks di background memakai `ink`.

## Hindari
Gradien halus, bayangan blur, glassmorphism, teks tipis, warna mentah di komponen.
