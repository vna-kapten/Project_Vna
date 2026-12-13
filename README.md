# Smart Lens Studio

Aplikasi studio kamera berbasis Next.js 14 untuk kamera web/Android WebView. Implementasi utama menjaga JPEG sensor asli tetap tanpa AI pixel modification, rasio capture dikunci per sesi, dan enam slot foto.

## Instalasi

```bash
npm install
cp .env.example .env.local
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Buka `http://localhost:3000`.

## Akun seed

- Admin: `admin@smartlens.local`
- Fotografer: `budi@smartlens.local`, `siti@smartlens.local`, `andi@smartlens.local`
- Password semua akun: `SmartLens123!`

## Konfigurasi

Isi `.env.local` untuk PostgreSQL/Supabase, Upstash Redis, NextAuth, dan OpenAI. Tanpa database, UI tetap dapat dijalankan dan API login akan memberi status database belum dikonfigurasi.

## Kamera

Browser meminta izin `navigator.mediaDevices.getUserMedia`. MediaPipe memuat model dari CDN; jika gagal, UI tetap menyediakan indikator luminance, blur sederhana, kontrol ISO, zoom, dan capture manual. Beri akses camera melalui HTTPS (localhost dianggap aman).

## Kompatibilitas

- Chrome/Edge desktop Android: dukungan terbaik untuk MediaStream, MP4/WebM image capture, dan viewfinder 4K.
- Safari iOS: getUserMedia didukung dengan HTTPS; constraint 4K dapat diturunkan otomatis oleh perangkat.
- Perangkat Android: rasio layar 16:9/20:9 hanya informasi; rasio foto tetap 4:5 atau 16:9.
- Kamera fisik underwater: gunakan keyboard/push-to-talk atau tombol fisik browser; deteksi waterproof perangkat dan bracketing native bergantung pada API perangkat.
