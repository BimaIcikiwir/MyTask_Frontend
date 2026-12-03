# MyTask • Frontend AI Planner

Frontend React + Vite dari MyTask. Halaman Harian, Mingguan, Bulanan, login, register, dan navigasi mobile menggunakan tampilan asal. Menu AI Planner menyatukan pemecahan target, penyesuaian jadwal dan evaluasi.

## Menjalankan lokal

1. Jalankan backend dari paket `MyTask_Backend_AI.zip` dan selesaikan migration. Lengkapi katalog periode serta kategori melalui seeder yang tercantum pada README backend.
2. Gunakan Node.js 24 LTS atau versi yang memenuhi kebutuhan Vite 8. Dari direktori yang berisi package.json, jalankan `npm ci`.
3. Salin `.env.example` ke `.env.local`. Isi `VITE_API_URL=http://127.0.0.1:8000`, tanpa akhiran /api. Client menambahkan prefix /api. Key serta model OpenAI berada di environment Laravel.
4. Jalankan `npm run dev` dan buka `http://localhost:5173`. Set `FRONTEND_ORIGIN` di Laravel sesuai URL browser (origin localhost dan 127.0.0.1 berbeda). Untuk deployment, isi VITE_API_URL dengan origin backend sebelum menjalankan `npm run build`. Direktori output Vite adalah dist. Konfigurasi rewrite Vercel bawaan mendukung route /dashboard/planner.
5. Daftar atau masuk, kemudian buat tugas Mingguan atau Bulanan dengan kategori dan tenggat mendatang.

## Menggunakan siklus planner

- **Planning.** Klik **Pecah target** pada task atau gunakan menu AI Planner. Tentukan menit per hari dan kesulitan target. Tinjau usulan, alasan dan hubungan milestone–langkah. Gunakan **Edit preview**, **Simpan edit**, lalu **Setujui rencana**. Tombol **Tolak** menutup preview. Refresh tab dapat memulihkan revisi yang telah disimpan.
- **Execution.** Langkah yang disetujui masuk ke halaman periode masing-masing. Centang tugas harian setelah selesai. Gunakan **Lihat progres langkah** pada induk untuk melihat jumlah langkah paling bawah yang selesai. Estimasi menit dapat diisi melalui form tambah/edit task biasa, termasuk task lama.
- **Evaluation.** Tab **Evaluasi** menampilkan statistik per rentang tenggat dan riwayat dengan pagination. Tombol **Minta rekomendasi AI** meminta interpretasi. Pengambilan statistik serta ringkasan sidebar tidak memakai kuota OpenAI.
- **Adaptation.** Tab **Sesuaikan jadwal** menggunakan waktu yang tersedia per hari dan rentang 1–31 hari. Buka detail **Kapasitas** untuk melihat kelebihan beban atau estimasi yang belum tersedia. Perubahan jadwal memakai preview serta persetujuan yang sama.

## Integrasi dan pengujian

Client menggunakan Axios dan token Sanctum yang sudah dipakai MyTask. `src/api/planner.js` membungkus endpoint tambahan. Kontrak request/response tersedia di `docs/Kontrak_API_MyTask.md` pada paket backend. ID periode dibaca dari katalog aktual. Task yang dibuat atau dianalisis memakai akun yang sedang login, termasuk admin.

Build produksi Vite dan ESLint untuk sumber aplikasi aktif berhasil dijalankan. Perintah pemeriksaan sumber aktif adalah `npx eslint src --ignore-pattern "**/dummy/**"`. Perintah bawaan `npm run lint` juga memeriksa contoh lama dalam folder dummy dan masih melaporkan 13 error pada contoh tersebut.

Pengujian browser memakai Chromium headless dengan Laravel, Sanctum dan SQLite lokal. Hanya respons provider OpenAI yang disimulasikan. Skenario yang dijalankan mencakup login, data kosong, pembuatan target bulanan, preview, edit, refresh, approve, eksekusi harian, progres induk, evaluasi, riwayat, menolak dan menyetujui perubahan jadwal, pesan kegagalan provider dan redirect setelah logout. Navigasi dan lebar konten diperiksa pada desktop 1350 px dan ponsel 390 px. Hosting produksi dan panggilan OpenAI berbayar belum diuji.
