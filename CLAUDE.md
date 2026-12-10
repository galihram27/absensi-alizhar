# CLAUDE.md

Sistem Monitoring Orang Tua & Absensi Real-Time — SMP Islam Al-Izhar Pondok Labu.
Cakupan: **aplikasi lengkap** — Login, Panel Admin, Portal Guru Ampu, Portal Guru Piket, Portal Orang Tua (desktop & mobile), Pengajuan Izin, Notifikasi, sampai rilis (Fase 1–16).

`PLAN.md` adalah spesifikasi lengkap (endpoint, aturan bisnis, kriteria penerimaan per fase) — **hanya ada di laptop** (di-`.gitignore`, tidak di GitHub); jangan di-commit. **Baca bagian fase yang sedang dikerjakan di `PLAN.md` sebelum menulis kode.** File ini hanya merangkum aturan yang berlaku di semua fase.

## Status & sumber kebenaran

- Kerjakan **fase demi fase secara berurutan** (`PLAN.md` §5). Jangan lanjut sebelum kriteria penerimaan fase sekarang terpenuhi.
- Skema database: `backend/prisma/schema.prisma` adalah sumber kebenaran (changelog di `PLAN.md` §10 / `REVISI_ERD.md`) — jangan mengarang skema sendiri; jika kolom yang dibutuhkan desain tidak ada, laporkan ke user dulu.
- **Tampilan: gambar di `high-fidelity-mockup/`** (daftar file per halaman di `PLAN.md` §2, skill `frontend-design`). Buka gambar halaman terkait sebelum membuat UI. Nama orang di mockup hanya contoh.
- Status turunan (status sesi, status harian, Hadir Terlambat, pembinaan, tindak lanjut, pekan ke-n) mengikuti `PLAN.md` §4 dan hanya diimplementasikan di `lib/statusKehadiran.ts`.
- Jika desain tidak menjelaskan sesuatu: ikuti `PLAN.md` §7 "Keputusan default" dan tandai di kode dengan `// TODO(desain): ...`. Hal yang masih terbuka ada di §8 — jangan diputuskan diam-diam.

## Stack (jangan tambah library lain tanpa alasan kuat)

- `frontend/`: React + TypeScript + Vite + Tailwind v4 + shadcn/ui, React Router, axios. Data diambil dengan `useEffect` + `useState` (tanpa TanStack Query).
- `backend/`: Node.js ≥ 22 + Express 5 + TypeScript, **Prisma 6.19** + PostgreSQL 15, zod (validasi hanya di backend), bcrypt, JWT di cookie httpOnly, express-rate-limit, exceljs + pdfkit (export), multer (lampiran izin). Test: Vitest + Supertest.
- "Real-time" = **polling HTTP** (30/60 detik). Tidak ada Socket.IO, mailer, WhatsApp API, monorepo, atau folder `shared/`.
- TypeScript `strict: true` di kedua folder.
- Ekstensi Prisma di VS Code bisa menandai `url` di `schema.prisma` sebagai error (aturan Prisma 7) — abaikan, yang berlaku `npx prisma validate` (Prisma 6).

## Perintah

**User selalu memakai Command Prompt (cmd) di Windows.** Setiap perintah yang diberikan ke user untuk dijalankan sendiri harus berupa sintaks cmd, bukan PowerShell atau bash: mis. `cd /d D:\Projects\absensi-alizhar\backend`, `set NAMA=nilai`, `del`, `rmdir /s /q`, `taskkill /PID <pid> /T /F`, `netstat -ano | findstr :5173`, dan `&&` untuk merangkai perintah. Perintah di blok bawah ini sudah berlaku di cmd.

```bash
# dari root proyek
docker compose up -d             # PostgreSQL 15 lokal

# backend (port 4000)
cd backend && npm run dev        # tsx watch
npm test                         # vitest run (backend/tests/, tanpa DB)
npm run test:db                  # test yang butuh DB berisi seed (tests/db/)
npm run seed
npm run db:reset                 # prisma migrate reset --force (+ seed) — dijalankan USER; Prisma menolak bila dipanggil Claude Code
npm run db:data-sinkronisasi     # buat ulang prisma/data-sinkronisasi.json (dummy)
npm run seed:produksi            # produksi: tahun ajaran aktif + admin pertama (tidak menghapus data)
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

Kode dikelompokkan **per aktor** di `backend/src/modules/` (`auth`, `umum`, `admin`, `laporan`, `guru-ampu`, `guru-piket`, `orang-tua`). Modul yang punya beberapa fitur dibagi **satu subfolder per fitur**, masing-masing dengan file `*.routes.ts` sendiri; file `<modul>.routes.ts` di akar modul hanya menggabungkan router subfolder. Contoh:

```
modules/admin/
├── admin.routes.ts        # adminRouter.use("/dashboard", dashboardRouter) ...
├── dashboard/             # dashboard.{routes,controller,service,repository}.ts
├── data-sekolah/          # data-sekolah.{routes,schema,controller,service,repository}.ts
└── sinkronisasi/
```

Modul kecil (`auth`, `umum`) tetap datar. Tiap fitur berlapis:

```
*.routes.ts -> middleware -> *.controller.ts -> *.service.ts -> *.repository.ts -> Prisma
```

| File | Tugas | Larangan |
|---|---|---|
| `*.routes.ts` | URL + method, pasang middleware & `validate(schema)` | berisi logika |
| `*.schema.ts` | skema zod body/query | |
| `*.controller.ts` | baca `req`, panggil service, kirim `res.status().json()` | memanggil Prisma |
| `*.service.ts` | aturan bisnis, hash password, status turunan, kirim notifikasi, log aktivitas | mengenal `req`/`res` |
| `*.repository.ts` | **semua** query Prisma (termasuk `$transaction`, `$queryRaw`) | aturan bisnis |

- Lapisan berupa **fungsi biasa yang di-export** — tanpa class, tanpa dependency injection.
- Error bisnis: `throw new AppError(status, "pesan")` dari service; `middleware/errorHandler.ts` mengubahnya menjadi `{ message }`.
- Bersama: `middleware/` (`requireAuth`, `requireRole`, `requireGuruPiket`, `validate`, `errorHandler`, `rateLimit`, `uploadLampiran`), `lib/` (`prisma`, `waktu`, `jamPelajaran`, `statusKehadiran`, `kepemilikan`, `notifikasi`, `AppError`, `asyncHandler`, `nik`, `paginasi`, `ekspor`).
- Route terproteksi: `/api/admin/*` → `requireRole('ADMIN')`; `/api/guru/*` → `requireRole('GURU')`; `/api/piket/*` → `requireRole('GURU')` + `requireGuruPiket`; `/api/orang-tua/*` → `requireRole('ORANG_TUA')` + cek kepemilikan anak di setiap endpoint.
- Aturan waktu sekolah (batas masuk 07:00, jadwal bel, pembinaan 20 menit, ambang BK/ortu) hanya dari `lib/jamPelajaran.ts`.
- Test service boleh me-mock repository dengan `vi.mock`; logika yang bergantung jam menerima parameter `sekarang` agar bisa diuji.

## Arsitektur frontend

- `pages/` per portal: `publik/`, `admin/`, `guru-ampu/`, `guru-piket/`, `orang-tua/`.
- Halaman → `services/` (fungsi API per fitur) → `lib/api.ts` (satu instance axios). **Halaman tidak memanggil axios langsung.**
- `routes.tsx` berisi semua route + `ProtectedRoute` per role.
- `components/ui/` = shadcn/ui; `components/layout/` = shell tiap portal (sidebar, header, bottom nav Orang Tua); `components/bersama/` = komponen lintas halaman.
- Polling lewat hook `usePolling`; timer pembinaan memakai jam server (`useWaktuServer`), bukan jam laptop.
- Warna disimpan sebagai token di `src/index.css` (Tailwind v4 `@theme` + variabel CSS shadcn: `primary`, `surface`, `accent-*`, `badge-*`, `status-*`) — **jangan hardcode hex di komponen**. Tampilan mengikuti `high-fidelity-mockup-2.0/` (sedang diterapkan bertahap): `primary` `#1F6F43`, font Plus Jakarta Sans, latar `#F3F5F7`, kartu putih bersudut 14px.

## Gaya kode: sederhana dan mudah dipahami

Kode harus bisa dibaca dan dirawat oleh mahasiswa/pengembang pemula. Utamakan kejelasan daripada kecanggihan.

- Pilih solusi paling lugas yang memenuhi kebutuhan; jangan membuat abstraksi, generic, atau helper "untuk jaga-jaga".
- Fungsi pendek dengan satu tugas; nama variabel/fungsi yang menjelaskan isinya (`jumlahSiswaAktif`, bukan `n` atau `data2`).
- Hindari trik ringkas yang sulit dibaca (ternary bertingkat, chaining panjang, regex rumit tanpa penjelasan) — pecah jadi beberapa baris/variabel bila perlu.
- Komentar menjelaskan **alasan** ("kenapa"), bukan mengulang apa yang sudah jelas dari kode.
- Satu file satu tanggung jawab; komponen React yang terlalu panjang dipecah menjadi komponen kecil yang diberi nama jelas.
- Ikuti pola yang sudah ada di proyek sebelum membuat pola baru.

## Bahasa & penamaan

- UI (label, pesan error, toast): **Bahasa Indonesia**.
- Kode/variabel/nama file: boleh bahasa Inggris. Nama tabel/kolom DB mengikuti `schema.prisma` (Indonesia, snake_case via `@map`).

## Aturan domain penting

- Role hanya `ADMIN`, `GURU`, `ORANG_TUA`. Guru Piket **bukan** role — guru dengan `jadwal_piket` (mencatat hanya di hari piketnya). Wali kelas dari `kelas.id_wali_kelas`.
- Login satu input "Username / NIK": tepat 16 digit angka → NIK orang tua (role wajib `ORANG_TUA`); selain itu → username guru/admin (case-insensitive). Karena itu username tidak boleh 16 digit angka.
- Pesan login salah selalu generik: "Username/NIK atau password salah." (401). Akun nonaktif → 403.
- **NIK adalah data pribadi**: tampilkan tersamar (`3171********0001`) di tabel/daftar, jangan masuk log, jangan ada di `/api/auth/me`. Response tidak pernah memuat `password_hash`.
- Orang tua hanya boleh mengakses data anak yang terhubung; guru hanya jadwal/rombel yang diampunya (atau rombel perwaliannya untuk verifikasi izin).
- Zona waktu semua logika tanggal: **Asia/Jakarta** (lewat `lib/waktu.ts`).
- Murid selalu dari data sekolah (sinkronisasi), tidak ada tambah/ubah manual. Data hasil sinkronisasi tidak dihapus, hanya `aktif = false`. Sinkronisasi pakai `upsert` dalam `prisma.$transaction`; sumber sementara `prisma/data-sinkronisasi.json` via `ambilDataSumber()`.
- Lampiran izin disimpan di `backend/uploads/izin/` dengan nama acak, hanya bisa diunduh lewat endpoint yang mengecek akses.
- Agregasi laporan dilakukan di SQL (`$queryRaw` / view), bukan loop di JS.
- Aksi penting dicatat ke `log_aktivitas` (LOGIN, SINKRONISASI, PEMETAAN_ORANG_TUA, KELOLA_ORANG_TUA, BUAT_AKUN, UBAH_AKUN, RESET_PASSWORD, HAPUS_AKUN, SUBMIT_ABSENSI, CATAT_KETERLAMBATAN, AJUKAN_IZIN, VERIFIKASI_IZIN).
- Notifikasi (lonceng, dalam aplikasi): Alfa & terlambat → orang tua; pengajuan izin baru → wali kelas; izin disetujui/ditolak → orang tua.

## Batasan

- **Jangan pernah memakai data nyata murid/orang tua.** Seed hanya data sintetis (`@faker-js/faker` locale `id_ID`, seed tetap, idempoten).
- Akun demo seed: `admin` / `Admin123!`, `guru.budi` / `Guru123!` (Matematika, wali kelas 7A, piket Sen/Rab/Jum), orang tua NIK `3171000000000001` / `OrangTua123!` (2 anak), `guru.nonaktif` / `Guru123!` (nonaktif). Akun penguji mode demo: `demo.admin` / `Demo123!` (admin), `demo.piket` / `Demo123!` (guru: mengajar 4 sesi tiap hari, wali kelas, piket Senin–Jumat) dan orang tua NIK `3171000000000999` / `Demo123!` (2 anak di kelas perwalian `demo.piket`). Saat `MODE_DEMO=true` ketiga akun penguji tidak bisa di-reset password, dinonaktifkan, diganti username/NIK, atau dihapus (`lib/akunPenguji.ts`). Server demo memakai `MODE_DEMO=true` dan password dari `backend/.env.demo` (`npm run seed:demo`, lihat `docs/PANDUAN-UJI-DEMO.md`).
- **Server dev yang dijalankan Claude Code wajib dimatikan tuntas setelah dipakai.** Menghentikan task background hanya mematikan pembungkus `npm`; proses `vite` / `tsx watch` di bawahnya tetap hidup, sehingga `npm run dev` milik user gagal ("Found another Vite dev process…") atau port 4000/5173 terpakai.
  - Sebelum menjalankan server: cek dulu apakah user sudah menjalankannya (`curl http://localhost:5173/`, `curl http://localhost:4000/api/health`). Jika sudah jalan, pakai server itu dan jangan menjalankan salinan kedua.
  - Setelah selesai: pastikan port 4000/5173 tidak lagi dipegang proses yang dijalankan Claude Code (cek PID lewat `Get-NetTCPConnection -LocalPort 4000,5173`) dan hentikan seluruh pohon prosesnya, bukan hanya `npm`. Jangan mematikan proses milik user.
  - Jika tidak bisa mematikannya sendiri, laporkan PID-nya ke user beserta perintah cmd `taskkill /PID <pid> /T /F` (cari PID dengan `netstat -ano | findstr :5173`).
