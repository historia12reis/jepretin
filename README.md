# Jepretin — Photo Booth Online Gratis, Tanpa Login

Jepretin adalah bilik foto (photo booth) online bertema **karnaval / pasar malam**:
meriah, penuh lampu, dan langsung mengajak bermain — bukan landing page yang kaku.
Pengguna memilih mode, layout, filter, dan frame, lalu menjepret dengan hitung mundur.
Hasil strip foto langsung bisa **diunduh (klik fotonya)** atau **dicetak** ukuran 4R.

Semua proses berjalan **100% di browser** (kamera + Canvas). Tidak ada backend,
tidak ada database, tidak ada login, dan foto pengguna **tidak pernah diunggah ke server**.

## Fitur

- **Mode kamera**: Berdua (crop rapat 4:3) atau Rame-rame (wide 16:9, untuk 4–6 orang)
- **Layout**: Strip 3 Pose (1×3), Strip 4 Pose (1×4), Grid 4 Pose (2×2)
- **8 filter** (preview live, dibakar ke hasil): Normal, Hitam Putih, Sepia, Vintage,
  Vivid, Hangat, Dingin, Lembut
- **8 frame tematik** yang digambar prosedural dengan Canvas API:
  Pasar Malam (signature), Balon Pastel, Romans Mawar, Wedding Emas, Neon Night,
  Retro Film, Natal, Minimal Putih
- **Hitung mundur** 3 / 5 / 10 detik per pose, angka besar animasi, efek flash,
  indikator "Pose 2 dari 3"
- **Hasil cetak 1200 × 1800 px** (4×6 inci @300dpi): klik foto = unduh PNG
  (`jepretin-<tanggal>.png`), tombol Unduh, tombol Cetak (`window.print` dengan
  `@page size 4in 6in`), tombol Foto Lagi
- Preview kamera mirrored seperti cermin, hasil jepretan **tidak** mirrored
- Pesan ramah berbahasa Indonesia bila izin kamera ditolak / kamera tidak ditemukan
- Menghormati `prefers-reduced-motion`, animasi hanya memakai transform/opacity

## Menjalankan Secara Lokal

Syarat: Node.js 20+ (dikembangkan & diverifikasi dengan Node 24, Next.js 16).

```bash
npm install
npm run dev
```

Buka http://localhost:3000 — halaman utama langsung berisi gerbang karnaval + bilik foto.
Rute `/booth` menampilkan bilik foto saja. Kamera hanya bekerja di `localhost` atau HTTPS.

Perintah lain:

```bash
npm run build   # build produksi (wajib lolos sebelum deploy)
npm run start   # menjalankan hasil build
npm run lint    # eslint
```

## Deploy ke Vercel (Gratis)

1. Push proyek ini ke repositori GitHub.
2. Di Vercel, pilih **Add New → Project**, lalu import repositori tersebut.
3. Framework akan terdeteksi otomatis sebagai **Next.js**. Tidak perlu environment
   variable apa pun, tidak perlu pengaturan tambahan — langsung **Deploy**.
4. Vercel menyediakan HTTPS secara otomatis, jadi kamera (`getUserMedia`) langsung berfungsi.

## Struktur Proyek

```
src/
  app/
    layout.tsx        # Font playful (Baloo 2, Nunito + font tematik frame) & metadata
    page.tsx          # Gerbang karnaval + bilik foto
    booth/page.tsx    # Halaman bilik foto saja
    globals.css       # Animasi karnaval, marquee, dan CSS cetak 4R
  components/
    Booth.tsx         # Mesin utama: kamera, hitung mundur, jepret, hasil
    CarnivalHero.tsx  # Lampu marquee, bendera segitiga, teks berjalan
  lib/
    frames.ts         # Konfigurasi data: 8 frame, 8 filter, layout, mode
    compose.ts        # Compositing Canvas 1200×1800 + gambar frame prosedural
```

## Catatan Lisensi Frame

Seluruh frame di Jepretin **orisinal dan digambar prosedural dengan Canvas API**
(latar gradasi, balon, hati, bunga, bintang, lampu rumbai, bendera segitiga, lubang film,
salju, dan garis neon digambar dari kode di `src/lib/compose.ts`, berdasarkan konfigurasi
di `src/lib/frames.ts`). Tidak ada aset, template, atau file dari TemplatesBooth maupun
situs pihak ketiga mana pun yang diunduh atau dipakai di proyek ini.

Font memakai Google Fonts open-source (Baloo 2, Nunito, Fredoka, Dancing Script,
Playfair Display, Bebas Neue) yang di-self-host otomatis oleh `next/font`.
