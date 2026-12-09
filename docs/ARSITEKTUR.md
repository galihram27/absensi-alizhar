# Arsitektur

## Gambaran umum

```
Browser (React SPA)
   │  axios, cookie httpOnly "token"
   ▼
/api/*  ──►  Express 5 (backend/src/app.ts)
               │ routes → middleware → controller → service → repository
               ▼
             Prisma 6  ──►  PostgreSQL 15
             uploads/izin/  (lampiran pengajuan izin)
```

- **Satu alamat untuk frontend dan API.** Pengembangan: proxy Vite (`/api` → `:4000`). Produksi: nginx di
  container `web`. Demo: rewrite Vercel ke Render. Karena itu cookie login cukup `sameSite: lax`.
- **"Real-time" = polling HTTP** dengan hook `usePolling`: 30 detik untuk halaman hari-ini guru & orang tua,
  60 detik untuk dashboard admin dan lonceng notifikasi. Polling berhenti saat tab tidak aktif.
- **Waktu:** semua logika tanggal memakai zona Asia/Jakarta (`lib/waktu.ts`). Timer pembinaan memakai jam
  server (`GET /api/waktu`, hook `useWaktuServer`), bukan jam laptop.

## Struktur folder

```
backend/
├── prisma/            schema.prisma (sumber kebenaran skema), migrations/, seed.ts (data contoh),
│                      seed-produksi.ts (admin & tahun ajaran), data-sinkronisasi.json (dummy)
├── src/
│   ├── app.ts         susunan middleware & router
│   ├── middleware/    requireAuth, requireRole, requireGuruPiket, validate, errorHandler,
│   │                  rateLimit, uploadLampiran, headerKeamanan
│   ├── lib/           prisma, env, waktu, jamPelajaran, statusKehadiran, kepemilikan,
│   │                  notifikasi, AppError, asyncHandler, nik, paginasi, ekspor, password, token
│   └── modules/       dikelompokkan per aktor:
│       ├── auth/  umum/                     (datar)
│       ├── admin/      dashboard/ data-sekolah/ sinkronisasi/ orang-tua/ akun/ verifikasi-izin/
│       ├── laporan/    kehadiran/ keterlambatan/ izin/ aktivitas/
│       ├── guru-ampu/  dashboard/ jadwal/ absensi/ riwayat/ verifikasi-izin/
│       ├── guru-piket/ dashboard/ catat/ riwayat/
│       └── orang-tua/  dashboard/ kehadiran/ riwayat/ anak/ aktivitas/ pengajuan-izin/
└── tests/             test tanpa DB; tests/db/ = test dengan DB berisi seed

frontend/src/
├── pages/             publik/ admin/ guru-ampu/ guru-piket/ orang-tua/
├── services/          fungsi API per fitur (halaman tidak memanggil axios langsung)
├── lib/api.ts         satu instance axios
├── components/        ui/ (shadcn), layout/ (shell tiap portal), bersama/ (lintas halaman)
├── routes.tsx         semua rute + ProtectedRoute per role
└── index.css          token warna (Tailwind v4 @theme) — komponen tidak memakai kode hex
```

## Lapisan backend

| File | Tugas | Tidak boleh |
|---|---|---|
| `*.routes.ts` | URL, method, middleware, `validate(schema)` | berisi logika |
| `*.schema.ts` | skema zod body/query | |
| `*.controller.ts` | membaca `req`, memanggil service, mengirim `res.status().json()` | memanggil Prisma |
| `*.service.ts` | aturan bisnis, status turunan, notifikasi, log aktivitas | mengenal `req`/`res` |
| `*.repository.ts` | semua query Prisma (termasuk `$transaction`, `$queryRaw`) | aturan bisnis |

Error bisnis dilempar sebagai `new AppError(status, "pesan")` dan diubah `errorHandler` menjadi `{ message }`.

## Aturan bisnis utama

| Aturan | Tempat |
|---|---|
| Jadwal bel, batas masuk 07:00, pembinaan 20 menit, ambang BK (3×) & panggilan orang tua (4×), mode demo | `lib/jamPelajaran.ts` |
| Status sesi guru, status per jam & harian orang tua, Hadir Terlambat, pembinaan, tindak lanjut, pekan ke-n, persentase | `lib/statusKehadiran.ts` |
| Orang tua hanya mengakses anak yang terhubung | `lib/kepemilikan.ts` (dipanggil di setiap endpoint orang tua) |
| Guru hanya jadwal yang diampunya; verifikasi izin hanya wali kelas murid itu | service modul guru-ampu |
| Guru piket = guru yang punya `jadwal_piket`; mencatat hanya di hari piketnya, setelah 07:00 | `middleware/requireGuruPiket`, `guru-piket.bersama.ts` |
| Absensi pelajaran dibuka 10 menit sebelum sesi, terkunci setelah tanggalnya lewat | `absensi.service.ts` |
| Notifikasi: Alfa & terlambat → orang tua; izin baru → wali kelas; izin diputuskan → orang tua | `lib/notifikasi.ts` |
| Agregasi laporan di SQL (`$queryRaw`) | repository modul `laporan` |

### Status kehadiran (ringkas)

- **Status harian murid:** prioritas Alfa → Sakit → Izin → Hadir. Hadir + tercatat terlambat di gerbang →
  **Hadir Terlambat** (tampilan orang tua).
- **Status sesi untuk guru:** Presensi Selesai · Belum Diabsen (sesi sudah mulai) · Menunggu Jam Pelajaran.
- **Persentase kehadiran:** Hadir (termasuk Hadir Terlambat) ÷ (Hadir + Izin + Sakit + Alfa) × 100, satu desimal.

## Sinkronisasi data sekolah

Murid, guru, kelas (+ wali kelas), mapel, dan ruang **selalu** berasal dari data sekolah — tidak ada tambah/ubah
murid manual. `POST /api/admin/sync` membaca file JSON (`FILE_DATA_SINKRONISASI`; di luar produksi bawaannya
`prisma/data-sinkronisasi.json` dummy), memvalidasi dengan zod, lalu `upsert` dalam satu `$transaction`.
Murid yang hilang dari sumber dijadikan `aktif = false` (tidak dihapus). Setiap proses tercatat di
`log_sinkronisasi`. Saat API website sekolah sudah jelas, cukup ganti fungsi `ambilDataSumber()`.

## Keamanan

- Password di-hash bcrypt; response tidak pernah memuat `password_hash`.
- JWT di cookie `httpOnly`, `sameSite=lax`, `secure` di produksi. Rate limit login per IP + username/NIK.
- Pesan login salah selalu generik; akun nonaktif → 403. Reset password oleh admin memaksa ganti password.
- **NIK adalah data pribadi:** ditampilkan tersamar (`3171********0001`), tidak masuk log, tidak ada di `/api/auth/me`.
- Lampiran izin disimpan dengan nama acak di `uploads/izin/`, tipe file dicek dari isi file (bukan nama), maksimal
  5 MB, dan hanya bisa diunduh lewat `GET /api/izin/:id/lampiran` yang mengecek hak akses.
- Header keamanan (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS di produksi), body JSON maks. 100 KB.
- Aksi penting dicatat di `log_aktivitas` (login, sinkronisasi, kelola akun/orang tua, absensi, keterlambatan, izin).

## Mode demo

`MODE_DEMO=true` hanya untuk server uji coba: aturan jam sekolah dilonggarkan dan ganti password dimatikan
(akun dipakai bersama). Lihat [PANDUAN-UJI-DEMO.md](PANDUAN-UJI-DEMO.md). Bawaannya mati.
