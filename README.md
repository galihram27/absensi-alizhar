# Sistem Monitoring Orang Tua & Absensi Real-Time

Aplikasi web absensi untuk **SMP Islam Al-Izhar Pondok Labu**. Guru mencatat kehadiran per jam pelajaran,
guru piket mencatat keterlambatan di gerbang beserta pembinaan 20 menit di perpustakaan, orang tua memantau
kehadiran anak dan mengajukan izin, dan tata usaha (admin) mengelola data serta laporan.

> Semua data di repositori ini **sintetis** (dibuat dengan faker). Jangan pernah memasukkan data murid/orang tua
> asli ke database pengembangan atau server demo.

## Fitur per peran

| Peran | Login | Fitur utama |
|---|---|---|
| **Admin** (tata usaha) | username | Dashboard kehadiran per jenjang, sinkronisasi data sekolah, data orang tua & pemetaan anak, kelola akun, laporan (kehadiran, keterlambatan, izin, aktivitas) + ekspor Excel/PDF, verifikasi izin kelas tanpa wali kelas |
| **Guru ampu** | username | Dashboard & jadwal mengajar, absensi per sesi (Hadir/Izin/Sakit/Alfa), riwayat absensi + ekspor; **wali kelas**: verifikasi pengajuan izin |
| **Guru piket** (guru dengan jadwal piket) | username | Catat keterlambatan, antrean & timer pembinaan 20 menit, riwayat, tindak lanjut (≥ 3× arahan BK, ≥ 4× panggilan orang tua) |
| **Orang tua** | NIK (16 digit) | Dashboard anak, kehadiran per jam hari ini, riwayat presensi, pengajuan izin dengan lampiran, notifikasi |

"Real-time" memakai polling HTTP (30/60 detik). Notifikasi tampil di lonceng dalam aplikasi.

## Teknologi

- **Frontend** (`frontend/`): React 19 + TypeScript + Vite, Tailwind CSS v4, shadcn/ui, React Router, axios.
- **Backend** (`backend/`): Node.js 24 + Express 5 + TypeScript, Prisma 6 + PostgreSQL 15, zod, JWT di cookie httpOnly,
  bcrypt, exceljs + pdfkit (ekspor), multer (lampiran izin). Test: Vitest + Supertest.

## Mulai cepat (pengembangan, Windows Command Prompt)

Butuh: Node.js ≥ 22, Docker Desktop.

```
cd /d D:\Projects\absensi-alizhar
docker compose up -d
copy .env.example backend\.env

cd backend
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

Di jendela Command Prompt kedua:

```
cd /d D:\Projects\absensi-alizhar\frontend
npm install
npm run dev
```

Buka <http://localhost:5173>. Akun contoh: `admin` / `Admin123!`, `guru.budi` / `Guru123!`,
orang tua NIK `3171000000000001` / `OrangTua123!`. Langkah lengkap: [docs/INSTALASI.md](docs/INSTALASI.md).

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/INSTALASI.md](docs/INSTALASI.md) | Instalasi pengembangan & produksi (Docker), HTTPS, update aplikasi |
| [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md) | Struktur folder, lapisan backend, aturan bisnis, keamanan |
| [docs/API.md](docs/API.md) | Daftar endpoint per peran |
| [docs/PENGUJIAN.md](docs/PENGUJIAN.md) | Test otomatis & checklist uji penerimaan |
| [docs/PANDUAN-PENGGUNA.md](docs/PANDUAN-PENGGUNA.md) | Panduan pemakaian per peran (dengan gambar) |
| [docs/BACKUP-RESTORE.md](docs/BACKUP-RESTORE.md) | Backup harian & cara memulihkan |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Server demo uji coba (Vercel + Render + Neon) |
| [docs/PANDUAN-UJI-DEMO.md](docs/PANDUAN-UJI-DEMO.md) | Mode demo & akun penguji untuk sesi kuesioner |
