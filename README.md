# Smart Lens Studio

Aplikasi studio kamera berbasis Next.js 14 untuk kamera web/Android WebView. Implementasi utama menjaga JPEG sensor asli tetap tanpa AI pixel modification, rasio capture dikunci per sesi, dan enam slot foto.

## Menjalankan lokal

```bash
npm install
Copy-Item .env.example .env.local
npx prisma generate
npm run db:push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`. Jika menggunakan Command Prompt, salin `.env.example` menjadi `.env.local` secara manual.

## Akun seed

- Admin: `admin@smartlens.local`
- Fotografer: `budi@smartlens.local`, `siti@smartlens.local`, `andi@smartlens.local`
- Password awal semua akun: `SmartLens123!` (segera ubah setelah login)

## Konfigurasi

Salin `.env.example` ke `.env.local`, lalu isi nilai berikut:

- `DATABASE_URL`: connection string PostgreSQL/Supabase. Database ini menyimpan akun, sesi, foto, dan log.
- `NEXTAUTH_SECRET`: rahasia acak panjang untuk menandatangani cookie sesi. Buat nilai baru untuk setiap environment; jangan commit atau bagikan nilainya.
- `NEXTAUTH_URL`: URL aplikasi, misalnya `http://localhost:3000`.
- `NEXT_PUBLIC_SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`: diperlukan untuk upload dan signed URL foto. Service role key hanya boleh berada di environment server dan tidak boleh diberi awalan `NEXT_PUBLIC_`.
- `SUPABASE_STORAGE_BUCKET`: nama bucket private yang sudah dibuat di Supabase (default `photos`).
- `OPENAI_API_KEY`: opsional, diperlukan untuk fitur AI. Tanpa key, endpoint AI mengembalikan error konfigurasi yang jelas.

`NEXT_PUBLIC_SUPABASE_ANON_KEY`, Upstash, dan Replicate disediakan untuk integrasi lanjutan, tetapi jalur autentikasi dan rate limit saat ini memakai PostgreSQL. Setelah mengisi database, jalankan `npx prisma generate`, `npm run db:push`, lalu `npm run db:seed`.

Untuk Vercel, isi environment variable di **Project Settings → Environment Variables** untuk environment yang dipakai, lalu redeploy. Jangan mengirim secret melalui chat atau memasukkannya ke source control. Jika database atau Supabase Storage belum dikonfigurasi, fitur login dan penyimpanan cloud tidak akan berfungsi.

Bucket foto harus private. Aplikasi menggunakan API server dengan service role dan pemeriksaan kepemilikan foto; jangan menggunakan service role key di browser. Upload saat ini melewati API route aplikasi, sehingga file besar dapat dibatasi oleh platform hosting.

## Kamera

Browser meminta izin `navigator.mediaDevices.getUserMedia`. MediaPipe memuat model dari CDN; jika gagal, UI tetap menyediakan capture manual. Beri akses kamera melalui HTTPS (localhost dianggap aman). Data gambar untuk enam slot lokal disimpan di IndexedDB agar tidak memenuhi kuota `localStorage`; metadata slot tetap disimpan di `localStorage`.

Setelah capture, pratinjau memberi pilihan untuk menggunakan foto atau menghapusnya dan memotret ulang. Jika foto sudah tersinkron ke cloud, penghapusan harus berhasil di server sebelum slot dikosongkan.

Pemilihan 0,5×/Ultra Wide dan telefoto memakai kamera fisik terpisah hanya jika browser menampilkannya. Jika tidak, 0,5× memberi keterangan bahwa lensanya tidak tersedia; zoom 2×/3× memakai zoom sensor bila didukung atau pemotongan digital. Mode Astro meminta exposure panjang hanya bila API kamera browser mendukungnya; browser standar tidak menyediakan stacking astro.

## Kompatibilitas

- Chrome/Edge desktop Android: dukungan terbaik untuk MediaStream, MP4/WebM image capture, dan viewfinder 4K.
- Safari iOS: getUserMedia didukung dengan HTTPS; constraint 4K dapat diturunkan otomatis oleh perangkat.
- Perangkat Android: rasio layar 16:9/20:9 hanya informasi; rasio foto tetap 4:5 atau 16:9.
- Kamera fisik underwater: gunakan keyboard/push-to-talk atau tombol fisik browser; deteksi waterproof perangkat dan bracketing native bergantung pada API perangkat.
