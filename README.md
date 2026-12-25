# Virtual Studio Office

Kantor virtual 3D dengan hingga lima anggota tim. Hanya anggota yang punya ID Discord yang muncul. React, TypeScript, Tailwind CSS, React Three Fiber.

## Menjalankan

Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
npm run dev      # mode pengembangan
npm run build    # hasil: satu file dist/index.html, bisa dibuka langsung
npm test         # uji pergerakan dan tabrakan
```

## Struktur

| Lokasi | Isi |
|---|---|
| `src/data/team.ts` | Nama, jabatan, tugas, status, dan area. Mulai dari sini untuk mengganti data contoh |
| `src/store.ts` | State aplikasi dan semua aksi (status, rapat, istirahat, catatan, kamera) |
| `src/sim/` | Tata letak, pencarian jalur A*, dan simulasi pergerakan. Tidak bergantung pada React |
| `src/scene/` | Ruangan, perabot, karakter, kamera, cahaya, dan tekstur layar |
| `src/ui/` | Panel, denah, dan dialog |
| `src/assets/characters/` | Lima model GLB dengan rangka dan 13 klip animasi |
| `scripts/build_characters.py` | Pembuat model GLB |

## Mengubah

- **Tata letak:** ubah posisi di `src/sim/layout.ts`, lalu jalankan `npm test`. Pengujian memastikan semua tujuan tetap terjangkau.
- **Karakter:** ubah `SPECS` di `scripts/build_characters.py`, lalu `pip install numpy scikit-image fast-simplification` dan `npm run characters`. Bila memakai GLB lain, nama klipnya perlu sama dengan tipe `Clip`, dan tulang yang dipakai kode bernama `handR` serta `eyes`.
- **Foto profil:** gambar di `src/assets/avatars/` tidak dibuat otomatis, jadi ganti juga bila karakter berubah.

## Menghubungkan Discord

Status dibaca lewat [Lanyard](https://github.com/Phineas/lanyard), tanpa token dan tanpa server sendiri.

1. Setiap anggota masuk ke server Discord Lanyard: https://discord.gg/UrXF2cfJ7F
2. Setiap anggota mengaktifkan Developer Mode di Discord, lalu klik kanan namanya sendiri dan pilih Copy User ID.
3. Isi ID (dalam tanda kutip) di `public/discord.json`, lalu build. Bila situs sudah di-build, cukup ubah `dist/discord.json` dan unggah ulang folder `dist`.

Bagian `status` di berkas yang sama menentukan pemetaannya. Nilai yang boleh dipakai: `working`, `available`, `meeting`, `break`, `gaming`, `away`, `creative`. Aplikasi dalam `aplikasiKerja` dihitung sebagai bekerja, aplikasi lain dihitung sebagai game.

Berkas `discord.json` tidak terbaca bila `index.html` dibuka dengan klik dua kali. Pakai `npm run dev`, atau isi ID lewat Settings.

Status anggota Lanyard dapat dibaca siapa pun yang mengetahui User ID-nya. Untuk data yang lebih tertutup, jalankan Lanyard sendiri dan ubah `server`.

## Status dan area

| Status | Area |
|---|---|
| Working | Meja kerja, creative studio |
| Available | Meja kolaborasi, titik lantai bebas |
| In Meeting | Ruang meeting |
| Break | Lounge |
| Gaming | Gaming station |
| Away | Pojok kopi |

## Tahap berikutnya

Pengaturan, nama, dan catatan disimpan di `localStorage`. Untuk multiplayer, kirim aksi di `store.ts` (misalnya `setStatus`, `goTo`, `walkTo`) lewat Supabase atau Firebase Realtime, lalu jalankan aksi yang sama di klien lain.
