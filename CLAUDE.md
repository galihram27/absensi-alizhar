# CLAUDE.md

Sistem Monitoring Orang Tua & Absensi Real-Time — SMP Al-Izhar Pondok Labu.
Tahap sekarang: **Login + Panel Admin** (Dashboard, Pengelolaan Data, Data Orang Tua, Kelola Akun, Laporan).

`PLAN.md` adalah spesifikasi lengkap (endpoint, aturan bisnis, kriteria penerimaan per fase). **Baca bagian fase yang sedang dikerjakan di `PLAN.md` sebelum menulis kode.** File ini hanya merangkum aturan yang berlaku di semua fase.

## Status & sumber kebenaran

- Kerjakan **fase demi fase secara berurutan** (Fase 1–10 di `PLAN.md` §3). Jangan lanjut sebelum kriteria penerimaan fase sekarang terpenuhi.
- Skema database: `schema.prisma` (+ `REVISI_ERD.md`) adalah sumber kebenaran. **Kedua file ini belum ada di repo** — minta ke user sebelum Fase 2; jangan mengarang skema sendiri.
- Jika desain tidak menjelaskan sesuatu: ikuti `PLAN.md` §5 "Keputusan default" dan tandai di kode dengan `// TODO(desain): ...`. Hal yang masih terbuka ada di §6 — jangan diputuskan diam-diam.

## Stack (jangan tambah library lain tanpa alasan kuat)

- `frontend/`: React + TypeScript + Vite + Tailwind + shadcn/ui, React Router, axios. Data diambil dengan `useEffect` + `useState` (tanpa TanStack Query).
- `backend/`: Node.js 20 + Express + TypeScript, Prisma + PostgreSQL 15, zod (validasi hanya di backend), bcrypt, JWT di cookie httpOnly, express-rate-limit. Test: Vitest + Supertest.
- Tidak ada monorepo/paket bersama, tidak ada Socket.IO, mailer, atau folder `shared/`.
- TypeScript `strict: true` di kedua folder.

## Perintah

```bash
# backend (port 4000)
cd backend && npm run dev        # tsx watch
npm test                         # vitest run (tests/ di backend/tests/)
npm run seed
npm run db:reset                 # prisma migrate reset --force (+ seed)
npx tsc --noEmit

# frontend (port 5173, proxy /api -> :4000)
cd frontend && npm run dev
npm run build
npx tsc --noEmit
```

Setiap fase ditutup dengan `npx tsc --noEmit` dan test relevan lulus, lalu **satu commit per fase** dengan pesan jelas.

## Alur penutupan fase & commit

1. Setelah satu fase selesai (tsc + test lulus), **berhenti dan laporkan ke user dulu**. Jangan commit dan jangan lanjut ke fase berikutnya sebelum user menyetujui.
2. Laporan berisi:
   - ringkasan apa yang dikerjakan dan file utama yang berubah,
   - hasil `npx tsc --noEmit` dan test (apa adanya, termasuk yang gagal/dilewati),
   - hal yang menyimpang dari `PLAN.md` atau ditandai `TODO(desain)`,
   - **daftar hal yang perlu diuji manual oleh user** jika ada (langkah konkret + hasil yang diharapkan, mengacu ke kriteria penerimaan fase).
3. Setelah user menyetujui: commit, lalu baru mulai fase berikutnya.
4. **Pesan commit selalu dalam Bahasa Indonesia**, contoh: `Fase 3: autentikasi login, logout, dan ganti password`.

## Arsitektur backend (wajib dipatuhi)

Kode dikelompokkan **per aktor** di `backend/src/modules/` (`auth`, `admin`, `guru-ampu`, `guru-piket`, `orang-tua`, `laporan`). Tiap fitur berlapis:

```
*.routes.ts -> middleware -> *.controller.ts -> *.service.ts -> *.repository.ts -> Prisma
```

| File | Tugas | Larangan |
|---|---|---|
| `*.routes.ts` | URL + method, pasang middleware & `validate(schema)` | berisi logika |
| `*.schema.ts` | skema zod body/query | |
| `*.controller.ts` | baca `req`, panggil service, kirim `res.status().json()` | memanggil Prisma |
| `*.service.ts` | aturan bisnis, hash password, log aktivitas | mengenal `req`/`res` |
| `*.repository.ts` | **semua** query Prisma (termasuk `$transaction`, `$queryRaw`) | aturan bisnis |

- Lapisan berupa **fungsi biasa yang di-export** — tanpa class, tanpa dependency injection.
- Error bisnis: `throw new AppError(status, "pesan")` dari service; `middleware/errorHandler.ts` mengubahnya menjadi `{ message }`.
- Bersama: `middleware/` (`requireAuth`, `requireRole`, `validate`, `errorHandler`, `rateLimit`), `lib/` (`prisma`, `waktu`, `kepemilikan`, `AppError`, `asyncHandler`, `nik`, `paginasi`).
- Semua route `/api/admin/*` memakai `requireAuth` + `requireRole('ADMIN')`.
- Test service boleh me-mock repository dengan `vi.mock`.

## Arsitektur frontend

- `pages/` mengikuti struktur navigasi: `publik/`, `admin/`, `guru-ampu/`, `guru-piket/`, `orang-tua/`.
- Halaman → `services/` (fungsi API per fitur) → `lib/api.ts` (satu instance axios). **Halaman tidak memanggil axios langsung.**
- `routes.tsx` berisi semua route + `ProtectedRoute` per role.
- `components/ui/` = shadcn/ui; `components/layout/` = sidebar, bottom nav, header.
- Warna disimpan sebagai token (`tailwind.config.ts` / variabel CSS shadcn: `primary`, `surface`, `accent-*`, `badge-*`) — **jangan hardcode hex di komponen**. `primary` sementara `#277A45` (hex final menunggu Figma). Font Poppins; latar `#F4F6F8`; kartu putih `rounded-xl`.

## Bahasa & penamaan

- UI (label, pesan error, toast): **Bahasa Indonesia**.
- Kode/variabel/nama file: boleh bahasa Inggris. Nama tabel/kolom DB mengikuti `schema.prisma` (Indonesia, snake_case via `@map`).

## Aturan domain penting

- Role hanya `ADMIN`, `GURU`, `ORANG_TUA`. Guru Piket **bukan** role — ditentukan dari `jadwal_piket` hari ini.
- Login satu input "Username / NIK": tepat 16 digit angka → NIK orang tua (role wajib `ORANG_TUA`); selain itu → username guru/admin (case-insensitive). Karena itu username tidak boleh 16 digit angka.
- Pesan login salah selalu generik: "Username/NIK atau password salah." (401). Akun nonaktif → 403.
- **NIK adalah data pribadi**: tampilkan tersamar (`3171********0001`) di tabel/daftar, jangan masuk log, jangan ada di `/api/auth/me`. Response tidak pernah memuat `password_hash`.
- Zona waktu semua logika tanggal: **Asia/Jakarta** (lewat `lib/waktu.ts`).
- Data hasil sinkronisasi tidak dihapus, hanya `aktif = false`. Sinkronisasi pakai `upsert` dalam `prisma.$transaction`; sumber sementara `prisma/data-sinkronisasi.json` via `ambilDataSumber()`.
- Agregasi laporan dilakukan di SQL (`$queryRaw` / view), bukan loop di JS.
- Aksi admin penting dicatat ke `log_aktivitas` (LOGIN, SINKRONISASI, PEMETAAN_ORANG_TUA, BUAT_AKUN, UBAH_AKUN, RESET_PASSWORD, HAPUS_AKUN).

## Batasan

- **Jangan pernah memakai data nyata murid/orang tua.** Seed hanya data sintetis (`@faker-js/faker` locale `id_ID`, seed tetap, idempoten).
- Modul Guru Ampu, Guru Piket, dan Orang Tua **belum** dikerjakan — cukup halaman placeholder (`/guru`, `/piket`, `/orang-tua`).
- Akun demo seed: `admin` / `Admin123!`, `guru.budi` / `Guru123!`, orang tua NIK `3171000000000001` / `OrangTua123!`.
