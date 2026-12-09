# Rencana Pengembangan — Aplikasi Lengkap

**Proyek:** Sistem Monitoring Orang Tua & Absensi Real-Time — SMP Islam Al-Izhar Pondok Labu
**Cakupan:** seluruh aplikasi web sampai siap dipakai: Login, Panel Admin, Portal Guru Ampu, Portal Guru Piket, Portal Orang Tua (desktop & mobile), Pengajuan Izin, Notifikasi, hingga rilis.
**Dokumen ini ditujukan untuk:** agent Claude Code di VS Code. Kerjakan fase demi fase, berurutan. Jangan lanjut ke fase berikutnya sebelum kriteria penerimaan fase sekarang terpenuhi dan user menyetujui (lihat `CLAUDE.md`).

> Sumber: Proposal v1.1 (16 Nov 2026) dan **23 gambar desain di `high-fidelity-mockup/`** (bagian 2).
> Skema database: `backend/prisma/schema.prisma` adalah sumber kebenaran. Perubahan dari ERD proposal dicatat di bagian 10 (salin ke `REVISI_ERD.md`).

**Status:** Fase 1 selesai (`d6b6af1`). Fase 2 selesai (`51f29e3`). Fase 3 selesai (`195344f`). Fase 4 selesai (`0fa8a88`). Fase 5 selesai (`8201ebc`). Fase 6 selesai (`ab561e9`). Fase 7 selesai (`928a5e3`). Fase 8 selesai (`001c4c9`). Fase 9 selesai (`be3920a`). Fase 10 selesai (`ece3edb`). Fase 11 selesai (`8647bea`). Fase 12 selesai (`130e2ed`). Fase 13 selesai (`8d9a42f`). Fase 14 selesai (`e631c9a`). Fase 15 selesai. Berikutnya: Fase 16.

---

## 0. Aturan kerja untuk agent

1. Bahasa UI: **Bahasa Indonesia** (semua label, pesan error, toast).
2. Kode, nama variabel, dan nama file dalam bahasa Inggris boleh, tapi **nama tabel/kolom database mengikuti `schema.prisma`** (bahasa Indonesia, snake_case lewat `@map`).
3. Jangan pernah memakai data nyata murid/orang tua. Seed hanya data sintetis. Nama di gambar mockup hanya contoh: jangan disalin ke seed atau di-hardcode.
4. Setiap fase diakhiri dengan: `npx tsc --noEmit` dan test yang relevan lulus, laporan ke user, lalu commit setelah disetujui.
5. **Tampilan mengikuti gambar di `high-fidelity-mockup/`** (skill `frontend-design`). Jika gambar tidak menjelaskan sesuatu, ikuti bagian **"Keputusan default"** dan tandai di kode dengan `// TODO(desain): ...`.
6. **Patuhi struktur modul & lapisan** (bagian 1 dan 3): kode per aktor di `modules/`, route tidak berisi logika, controller tidak memanggil Prisma langsung, query database hanya di repository. Lapisan berupa **fungsi biasa yang di-export** (tanpa class, tanpa dependency injection). Jangan menambah library di luar bagian 1 tanpa alasan kuat.
7. Aturan waktu sekolah (batas masuk, jadwal bel, durasi pembinaan, ambang BK) hanya diambil dari `backend/src/lib/jamPelajaran.ts`, jangan ditulis ulang di tempat lain.

---

## 1. Stack & arsitektur (layered)

Satu repository `absensi-alizhar/` berisi `frontend/` (tampilan), `backend/` (API), dan `docs/`. Frontend dan backend punya `package.json` sendiri. Tidak ada monorepo/paket bersama, tidak ada Socket.IO.

```
Browser (React)  ──HTTP/JSON──▶  Express API  ──Prisma──▶  PostgreSQL
   frontend/                         backend/        └─▶ backend/uploads/ (lampiran izin)
```

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Frontend | React + TypeScript + Vite + Tailwind CSS v4 + **shadcn/ui** | Komponen dasar di `components/ui/`. Ikon `lucide-react` |
| Routing | React Router | |
| Panggil API | `axios` (satu instance di `src/lib/api.ts`), dibungkus per fitur di `src/services/` | Data diambil dengan `useEffect` + `useState` |
| Backend | Node.js ≥ 22 + Express 5 + TypeScript | **Modul per aktor**, berlapis routes → controller → service → repository → Prisma |
| Database | PostgreSQL 15 + **Prisma 6.19** | Prisma ≥ 7 tidak menerima `url` di datasource skema ini |
| Auth | **bcrypt** + **JWT di cookie httpOnly**, `express-rate-limit` untuk login | |
| Validasi input | `zod` di backend saja | Frontend cukup validasi sederhana |
| Export | `exceljs` (Excel) dan `pdfkit` (PDF) di backend | Tombol Export/Unduh di Admin, Guru Ampu, Guru Piket |
| Upload | `multer` (disk storage) | Lampiran pengajuan izin: PDF/JPG/PNG maks 5 MB |
| "Real-time" | **Polling** HTTP (bukan WebSocket) | Lihat Keputusan default #6 |
| Testing | Vitest + Supertest (unit & endpoint), `tests/db/` untuk test yang butuh database | Frontend dites manual dengan checklist |

### Modul & lapisan backend

```
Request ─▶ *.routes.ts ─▶ middleware ─▶ *.controller.ts ─▶ *.service.ts ─▶ *.repository.ts ─▶ Prisma
```

| File | Tugas | Tidak boleh |
|---|---|---|
| `*.routes.ts` | URL + method, pasang middleware & validasi, arahkan ke controller | Berisi logika |
| `*.schema.ts` | Skema zod body/query | |
| `*.controller.ts` | Baca `req`, panggil service, kirim `res.status().json()` | Memanggil Prisma |
| `*.service.ts` | Aturan bisnis, hash password, hitung status turunan, kirim notifikasi, catat log | Mengenal `req`/`res` |
| `*.repository.ts` | Semua query Prisma (termasuk `$transaction`, `$queryRaw`) | Berisi aturan bisnis |

Folder bersama:
- `middleware/` → `requireAuth`, `requireRole(...roles)`, `requireGuruPiket`, `validate(schema)`, `errorHandler`, `rateLimit`, `uploadLampiran` (multer).
- `lib/` → `prisma.ts`, `waktu.ts` (tanggal/jam Asia/Jakarta), `jamPelajaran.ts` (bel, batas masuk, pembinaan, ambang), `kepemilikan.ts` (cek data milik orang tua/guru yang login), `statusKehadiran.ts` (aturan status turunan, bagian 4), `notifikasi.ts` (helper kirim notifikasi dari service), `AppError.ts`, `asyncHandler.ts`, `nik.ts`, `paginasi.ts`, `ekspor.ts` (helper exceljs/pdfkit).

Error bisnis dilempar dari service sebagai `new AppError(404, "…")`, diubah jadi `{ message }` oleh `errorHandler`.

### Frontend
- `pages/` per portal: `publik/`, `admin/`, `guru-ampu/`, `guru-piket/`, `orang-tua/`.
- `routes.tsx` berisi semua route + `ProtectedRoute` (daftar role yang boleh, plus syarat tambahan seperti guru piket).
- Halaman → `services/` → `lib/api.ts`. Halaman tidak memanggil axios langsung.
- `components/ui/` (shadcn), `components/layout/` (shell tiap portal, header, bottom nav), `components/bersama/` (StatCard, PageHeader, DataTable, Pagination, StatusBadge, NotifikasiBell, PemilihAnak, dst.).
- Hook kecil di `src/hooks/`: `usePolling(fn, ms)`, `useWaktuServer()` (selisih jam server untuk timer pembinaan).

---

## 2. Desain (sumber kebenaran tampilan)

| Portal | Halaman | File di `high-fidelity-mockup/` |
|---|---|---|
| Publik | Login (desktop) | `Login.png` |
| Publik | Login (mobile) | `Login - Mobile.png` |
| Admin | Dashboard | `Admin - Dashboard.png` |
| Admin | Pengelolaan Data Siswa | `Admin - Pengelolaan Data.png` |
| Admin | Data Orang Tua | `Admin - Data Orang Tua.png` |
| Admin | Kelola Akun | `Admin - Kelola Akun.png` |
| Admin | Laporan | `Laporan Presensi.png` |
| Guru Ampu | Dashboard | `Guru Ampu - Dashboard.png` |
| Guru Ampu | Jadwal Mengajar | `Guru Ampu - Jadwal Mengajar.png` |
| Guru Ampu | Absensi Pelajaran | `Guru Ampu - Absensi Pelajaran.png` |
| Guru Ampu | Riwayat Absensi | `Guru Ampu - Riwayat Absensi.png` |
| Guru Piket | Dashboard | `Guru Piket -Dashboard.png` |
| Guru Piket | Catat Keterlambatan | `Guru Piket - Catat Keterlambatan.png` |
| Guru Piket | Riwayat & Pembinaan | `Guru Piket - Riwayat & Pembinaan.png` |
| Orang Tua | Dashboard (desktop / mobile) | `Orang Tua Dashboard.png` / `MOBILE VIEWPORT CONTAINER_ 390px x 844px.png` |
| Orang Tua | Kehadiran & Presensi (desktop / mobile) | `Orang Tua - Kehadiran & Presensi.png` / `…-1.png` |
| Orang Tua | Riwayat Presensi (desktop / mobile) | `Orang Tua - Riwayat Presensi.png` / `…-1.png` |
| Orang Tua | Pengajuan Izin (desktop / mobile) | `Orang Tua - Pengajuan Izin.png` / `…-1.png` |

**Belum ada desain** (ikuti gaya mockup terdekat, tandai `TODO(desain)`): Ganti Password, Verifikasi Izin (wali kelas), semua modal/form tambah-ubah, dialog detail, dropdown notifikasi, halaman 403/404, tampilan mobile untuk Admin/Guru.

**Aset:** logo Al-Izhar diekspor dari Figma ke `frontend/src/assets/`. Jangan memotong dari screenshot. Selama belum ada, pakai ikon topi wisuda dalam lingkaran (seperti sidebar mockup).

### Pola visual bersama
- **Shell desktop (semua portal):** sidebar hijau ±264px (header ikon bulat + "Al-Izhar" + label portal; menu ikon outline putih; item aktif = latar hijau lebih terang + garis tepi tipis; di bawah: kartu profil + tombol keluar). Header atas putih: nama sekolah + sub-judul portal, chip hijau muda **"T.A. 2026/2027 • Semester …"**, chip tanggal (Guru Piket), lonceng notifikasi (titik merah bila ada yang belum dibaca), avatar.
- **Perbedaan per portal:**
  - Admin: label "Panel Admin", profil nama + "Administrator", tombol "Keluar".
  - Guru Ampu: label "Panel Guru", header "Portal Akademik Presensi Guru Ampu", profil nama + mapel yang diampu + chip "NIP: …", tombol "Keluar Portal".
  - Guru Piket: label "Panel Guru Piket", header "Portal Guru Piket Kedisiplinan", profil nama + NIP + "Piket Kedisiplinan", tombol "Keluar Portal".
  - Orang Tua: label "Portal Orang Tua" + badge "SMP", profil inisial + nama + "Wali {nama anak} {kelas}", ikon keluar di kartu profil.
- **Mobile Orang Tua (< 768px):** header hijau (logo, "Al-Izhar" + badge SMP, "Portal Orang Tua", lonceng, ikon profil) dan **bottom navigation** 4 item: Dashboard, Presensi, Riwayat, Ajukan Izin.
- **Kepala halaman:** eyebrow/breadcrumb kecil hijau, judul besar, sub-judul abu, chip tanggal di kanan, tombol aksi utama hijau.
- **Kartu KPI:** putih, `rounded-xl`, garis atas berwarna (hijau/ungu/merah/kuning/biru sesuai mockup) atau ikon dalam lingkaran.
- **Tabel:** header huruf kapital kecil abu; baris berupa blok abu muda membulat; kolom NO dua digit; footer "Menampilkan x–y dari N …" + paginasi `‹ Sebelumnya 1 2 3 … Berikutnya ›`.
- **Warna status kehadiran (dipakai di semua portal):** Hadir = hijau, Izin = kuning, Sakit = kuning/amber, Tidak Hadir/Alfa = merah, Hadir Terlambat = oranye, Menunggu = abu.

### Identitas visual
- Font sementara **Poppins** (sudah terpasang). Mockup Guru, Orang Tua, dan Login terbaru tampak memakai font sans geometris lain (mirip Plus Jakarta Sans), lihat Pertanyaan Terbuka #6.
- Hijau utama: token `primary` = `#277A45` sementara (hex final dari Figma). Sidebar Orang Tua/Login tampak hijau lebih tua (±`#1B6B3A`).
- Latar area kerja `#F4F6F8`. Kartu putih `rounded-xl`, bayangan sangat halus.
- Semua warna sebagai token di `frontend/src/index.css` (`primary`, `surface`, `accent-*`, `badge-*`, `status-*`). Jangan hardcode hex di komponen.

---

## 3. Struktur folder

```
absensi-alizhar/
├── high-fidelity-mockup/                 # gambar desain
├── frontend/src/
│   ├── pages/{publik,admin,guru-ampu,guru-piket,orang-tua}/
│   ├── components/{ui,layout,bersama}/
│   ├── services/                         # authService, notifikasiService, akunService, …
│   ├── hooks/                            # usePolling, useWaktuServer
│   ├── lib/                              # api.ts, format.ts, AuthContext.tsx, utils.ts
│   ├── assets/
│   ├── routes.tsx
│   └── main.tsx
├── backend/
│   ├── prisma/{schema.prisma, migrations/, seed.ts, seed-produksi.ts, data-sinkronisasi.json, buat-data-sinkronisasi.ts}
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/          # login, logout, me, ganti password
│   │   │   ├── umum/          # tahun ajaran aktif, ringkasan publik login, notifikasi (semua role)
│   │   │   ├── admin/         # admin.routes.ts + subfolder per fitur: dashboard/, data-sekolah/, sinkronisasi/, orang-tua/, akun/, verifikasi-izin/
│   │   │   ├── laporan/       # rekap kehadiran, keterlambatan, aktivitas, export
│   │   │   ├── guru-ampu/     # subfolder: dashboard/, jadwal/, absensi/, riwayat/, verifikasi-izin/ (wali kelas)
│   │   │   ├── guru-piket/    # subfolder: dashboard/, keterlambatan/, riwayat/
│   │   │   └── orang-tua/     # subfolder: dashboard/, kehadiran/, riwayat/, pengajuan-izin/
│   │   ├── middleware/
│   │   ├── lib/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── uploads/                          # lampiran izin (di-.gitignore)
│   └── tests/{*.test.ts, db/}
├── docs/{arsitektur.md, api.md, instalasi.md, pengujian.md, panduan-pengguna.md}
├── docker-compose.yml                    # dev: PostgreSQL
├── docker-compose.prod.yml               # rilis (Fase 16)
├── .env.example
└── README.md
```

---

## 4. Peran, portal, dan aturan turunan

### Peran & akses
| Role | Login dengan | Portal | Catatan |
|---|---|---|---|
| `ADMIN` | username | `/admin` | Tata usaha |
| `GURU` | username | `/guru` (Guru Ampu) | Semua guru berakun |
| `GURU` + punya `jadwal_piket` | username | `/piket` (Guru Piket) | Guru Piket **bukan** role; akses portal piket bila guru punya jadwal piket. Mencatat keterlambatan hanya pada hari piketnya. |
| `GURU` + wali kelas | username | `/guru/verifikasi-izin` | Menu muncul bila guru menjadi wali kelas suatu rombel |
| `ORANG_TUA` | **NIK** | `/orang-tua` | Hanya melihat data anak yang terhubung (`orang_tua_murid`) |

Guru yang juga piket: sidebar Guru Ampu menampilkan tautan "Portal Piket" (dan sebaliknya) — `TODO(desain)`.

### Aturan status turunan (`lib/statusKehadiran.ts`, satu sumber untuk semua portal)
1. **Status per sesi (orang tua):** dari `absensi_pelajaran`. Bila belum ada record dan sesi belum mulai/sedang berjalan → **Menunggu**. Bila status Hadir, murid tercatat terlambat hari itu, dan sesi dimulai sebelum jam tibanya → **Hadir Terlambat**.
2. **Status harian murid:** prioritas **Alfa** (di sesi mana pun) → **Sakit** → **Izin** → **Hadir**. Hadir + tercatat terlambat → **Hadir Terlambat** (untuk tampilan orang tua; di Laporan admin keterlambatan dihitung di kolom tersendiri). Hari tanpa record sama sekali tidak dihitung.
3. **Status sesi untuk guru:** **Presensi Selesai** (sudah ada record untuk jadwal+tanggal) · **Belum Diabsen** (sesi sudah dimulai, belum ada record) · **Menunggu Jam Pelajaran** (sesi belum dimulai).
4. **Pembinaan keterlambatan:** **Sedang Pembinaan** bila `pembinaan_diselesaikan_pada` kosong dan sekarang < `pembinaan_mulai` + 20 menit; selain itu **Pembinaan Selesai** — "Disubmit piket" bila diselesaikan manual, "Otomatis" bila lewat 20 menit.
5. **Tindak lanjut keterlambatan:** akumulasi keterlambatan murid di bulan berjalan: ≥ 3 → **Arahan BK**, ≥ 4 → **Panggilan Orang Tua**.
6. **Pekan ke-n:** `floor((tanggal − tahun_ajaran.tanggal_mulai) / 7) + 1` dari tahun ajaran aktif.
7. **Persentase kehadiran:** Hadir (termasuk Hadir Terlambat) / (Hadir + Izin + Sakit + Alfa) × 100, satu desimal.

---

## 5. Fase pengerjaan

### Fase 1 — Fondasi proyek ✅ selesai
Backend Express + frontend Vite/React/Tailwind/shadcn, `docker-compose.yml` PostgreSQL 15, `.env.example`, `GET /api/health`, proxy Vite `/api`, token warna, TypeScript strict.

### Fase 2 — Database & seed ✅ selesai
**Tugas**
1. `schema.prisma` lengkap untuk semua portal (perubahan di bagian 10). Migrasi awal `prisma/migrations/…_init`.
2. `data-sinkronisasi.json` (dummy "dari website sekolah"): 40 guru ber-NIP & mapel, 27 rombel + wali kelas + ruang, 330 murid, 10 mapel, 30 ruang. Generator: `npm run db:data-sinkronisasi`.
3. `seed.ts` (sintetis, idempoten): tahun ajaran, admin, guru + akun, jadwal piket, kelas, 336 murid (6 nonaktif), 25 orang tua + relasi anak + akun, jadwal Senin–Jumat (4 sesi × 2 JP per rombel, tanpa bentrok), absensi pelajaran & keterlambatan 3 minggu terakhir, pengajuan izin (menunggu & disetujui, tercermin di absensi), notifikasi, log sinkronisasi & aktivitas.
4. Akun demo: `admin`/`Admin123!`, `guru.budi`/`Guru123!` (Matematika, wali kelas 7A, piket Sen/Rab/Jum), orang tua NIK `3171000000000001`/`OrangTua123!` (2 anak: 7A & 8B), `guru.nonaktif`/`Guru123!` (nonaktif).
5. Script: `db:reset`, `db:migrate`, `seed`, `test:db`.

**Kriteria penerimaan**
- `npm run db:reset` sukses dan bisa diulang dengan hasil sama.
- `npm run test:db` lulus (UNIQUE NIS, NIK, `orang_tua_murid`, username; isi seed sesuai).

### Fase 3 — Autentikasi (backend) ✅ selesai
**Endpoint**
| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/login` | `{ identifier, password, ingatPerangkat? }`. `identifier` = username (guru/admin) atau NIK 16 digit (orang tua) |
| POST | `/api/auth/logout` | hapus cookie |
| GET | `/api/auth/me` | `{ id, username, nama, role, isGuruPiket, isGuruPiketHariIni, isWaliKelas, harusGantiPassword, guru?: { nip, mapel[] }, anak?: [{ id, nama, kelas }] }` — tanpa NIK |
| POST | `/api/auth/change-password` | `{ passwordLama, passwordBaru }` |

**Aturan**
- Tepat 16 digit angka → cari `orang_tua.nik` lalu akunnya (wajib `ORANG_TUA`); selain itu → `akun.username` (case-insensitive, role `GURU`/`ADMIN`). `bcrypt.compare`.
- Username tidak boleh 16 digit angka.
- Nonaktif → 403 "Akun Anda dinonaktifkan. Hubungi admin sekolah." Salah → 401 "Username/NIK atau password salah."
- Rate limit: 10 gagal / 15 menit per IP+identifier → 429.
- Sukses: cookie `token` httpOnly, `sameSite=lax`, `secure` di produksi. **Ingat perangkat** dicentang → JWT & cookie 30 hari; tidak → cookie sesi + JWT `JWT_EXPIRES_IN` (8 jam). Update `terakhir_login`, log `LOGIN`.
- `requireAuth` + `requireRole(...)` di semua route terproteksi; `requireGuruPiket` untuk `/api/piket/*`.

**Kriteria penerimaan (Vitest + Supertest)**
- Login guru/admin pakai username → 200 + cookie; orang tua pakai NIK → 200.
- Orang tua pakai username → 401; guru pakai NIK → 401; password salah → 401; nonaktif → 403; percobaan ke-11 → 429.
- `/api/auth/me` tanpa cookie → 401; GURU ke `/api/admin/*` → 403; ORANG_TUA ke `/api/guru/*` → 403.
- Response tidak pernah memuat `password_hash` atau NIK.

### Fase 4 — Login & kerangka semua portal ✅ selesai
**Desain:** `Login.png`, `Login - Mobile.png`.
- **Desktop:** kiri panel hijau (chip T.A., eyebrow "SISTEM PRESENSI & PEMANTAUAN", judul sekolah, paragraf deskripsi, dua kartu info "Cakupan Jenjang SMP Terpadu ±N Siswa" dan "Pencatatan Digital Terarah — Wali & Piket", alamat di bawah). Kanan latar abu: teks kecil "Akses Portal Terverifikasi", chip "SMP Islam Al-Izhar"; kartu putih **"Masuk ke Portal"** + sub "Satu pintu akses untuk seluruh layanan presensi dan informasi sekolah.", input Username, input Kata Sandi + tautan "Sembunyikan/Lihat", centang **"Ingat perangkat ini"**, tautan **"Lupa kata sandi?"**, tombol hijau **"Masuk ke Portal"**, footer kartu "Bantuan Tata Usaha". Footer halaman "© 2026 SMP Islam Al-Izhar Pondok Labu".
- **Mobile:** header hijau (chip "SMP • Pondok Labu", chip T.A., logo + nama sekolah + "Sistem Monitoring Orang Tua & Absensi Real-Time"), kartu "Masuk ke Portal" menimpa header.

**Tugas**
1. `pages/publik/Login.tsx` sesuai desain. Label input pertama **"Username / NIK"**, placeholder "Username (guru/admin) atau NIK (orang tua)" (mockup menulis email/NIS — Pertanyaan Terbuka #14).
2. Ikon mata, loading, pesan error (kotak merah muda), `autocomplete`, Enter untuk submit.
3. "Lupa kata sandi?" dan "Bantuan Tata Usaha" → dialog: reset kata sandi dilakukan Tata Usaha (admin) + kontak (`TODO(desain)`, konten dari Pertanyaan Terbuka #15).
4. Angka "±N Siswa" & chip T.A. dari `GET /api/publik/ringkasan` → `{ jumlahSiswaAktif, tahunAjaran: { nama, semester } }` (tanpa login).
5. `AuthContext` (`/api/auth/me` saat aplikasi dibuka), `ProtectedRoute`, redirect per role (ADMIN → `/admin`, GURU → `/guru`, ORANG_TUA → `/orang-tua`), `/login` saat sudah login → beranda role.
6. **Shell 4 portal** (`components/layout/`): `AdminLayout`, `GuruLayout`, `PiketLayout`, `OrangTuaLayout` (dengan bottom nav di < 768px) sesuai bagian 2. Halaman isi sementara placeholder.
7. **Header bersama:** chip T.A. dari `GET /api/tahun-ajaran/aktif`; **lonceng notifikasi**: `GET /api/notifikasi?belumDibaca=` (polling 60 detik), dropdown daftar 10 terbaru, klik → tandai dibaca & buka `tautan`; `PATCH /api/notifikasi/:id/baca`, `PATCH /api/notifikasi/baca-semua`.
8. Halaman **Ganti Password** (`/ganti-password`, semua role); `harusGantiPassword = true` → dipaksa ke halaman ini dulu.
9. Halaman 403 & 404 sederhana.

**Kriteria penerimaan**
- Desktop 1440px cocok `Login.png`; mobile 390px cocok `Login - Mobile.png`.
- Ketiga akun demo masuk ke portal masing-masing; login salah menampilkan error tanpa menghapus input.
- Rute portal lain → diarahkan ke beranda role; tanpa login → `/login`.
- Lonceng menampilkan jumlah belum dibaca dari seed; klik menandai dibaca.
- Keluar menghapus sesi.

### Fase 5 — Admin: Dashboard ✅ selesai
**Desain** `Admin - Dashboard.png`: judul "Dashboard Admin", "Selamat Datang kembali, {nama}!", chip tanggal; kartu **Ringkasan Kehadiran Per Jenjang** (chip "Live Update"; per tingkat: "Kelas 7 (9 Kelas)", "N Siswa Terdaftar", "97,5% Hadir" + progress + badge status); kartu **Aktivitas Sistem Terbaru** ("Lihat Semua" → `/admin/laporan?tipe=aktivitas`); kartu **Akses Cepat Admin** ("Tambah Siswa Baru" diganti **"Sinkronisasi Data"** → `/admin/data?sinkron=1`, "Kelola Akun Pengguna" → `/admin/akun`, "Unduh Laporan Bulanan" → PDF rekap bulan berjalan).

**Endpoint** `GET /api/admin/dashboard` → `{ kehadiranPerJenjang: [{ tingkat, jumlahKelas, jumlahSiswa, persenHadir, status }], aktivitasTerbaru: [...5], sinkronisasiTerakhir }`.

**Aturan:** persen = kehadiran **hari ini** per tingkat (aturan bagian 4); status ≥ 95% "Optimal", 90–94,9% "Perlu Perhatian", < 90% "Rendah", tanpa data "Belum ada data". Polling 60 detik. Sinkronisasi terakhir gagal → banner merah kecil (`TODO(desain)`).

**Kriteria:** angka sesuai query manual; aktivitas terbaru di atas; tombol akses cepat benar.

### Fase 6 — Admin: Pengelolaan Data Siswa & Sinkronisasi ✅ selesai
**Desain** `Admin - Pengelolaan Data.png`: eyebrow "DATA INDUK AKADEMIK • T.A. …", judul "Pengelolaan Data Siswa", chip tanggal, tombol "Export Data", tombol hijau (lihat keputusan); tab **Kelas 7/8/9**, chip rombel **A–I** (dari data), kotak "Rombel Terpilih: Kelas 8–B • N Siswa" + "x% Aktif"; search nama/NIS, filter Status; tabel NO, Nama Siswa + NIS, Jenis Kelamin, Wali Kelas, Status, Aksi. Pilihan di query string `?tingkat=8&rombel=B`.

**Keputusan:** murid selalu dari data sekolah (sinkronisasi), tidak ada tambah/ubah manual. Tombol "+ Tambah Siswa Baru" → **"Sinkronisasi Data"** (dialog konfirmasi, `?sinkron=1`); ikon pensil → **"Lihat"** (dialog detail read-only: NIS, nama, jenis kelamin, kelas, wali kelas, orang tua terhubung). Waktu & status sinkronisasi terakhir tampil kecil di bawah tombol. Tab Jadwal/Data Guru tidak dikerjakan (tidak ada desain).

**Endpoint:** `GET /api/admin/kelas?tingkat=`, `GET /api/admin/kelas/:id/murid?search=&status=&page=&limit=`, `GET /api/admin/kelas/:id/murid/export`, `GET /api/admin/murid/:id`, `GET /api/admin/guru?search=&tanpaAkun=true`, `POST /api/admin/sync`, `GET /api/admin/sync/logs`.

**Sinkronisasi** (`sinkronisasi.service.ts`, sumber via `ambilDataSumber()` = `prisma/data-sinkronisasi.json`): log `BERJALAN` → validasi (NIS, nama, kelas wajib) → upsert dalam `$transaction` (murid by NIS; guru/mapel/ruang by `kode_sumber`; kelas by `nama_kelas` + wali kelas) → murid hilang dari sumber `aktif = false`, muncul lagi → aktif → log `SUKSES`/`GAGAL` + jumlah → `log_aktivitas` `SINKRONISASI`.

**Kriteria:** sync 2× tanpa duplikat; data invalid → rollback + log `GAGAL`; sync atas data seed → 0 ditambah, 0 dinonaktifkan; navigasi Kelas 8 → B benar.

### Fase 7 — Admin: Data Orang Tua & pemetaan ✅ selesai
**Desain** `Admin - Data Orang Tua.png`: eyebrow "DIREKTORI KONTAK • {tanggal}", judul "Data Orang Tua & Wali Murid", tombol "+ Tambah Data Orang Tua"; KPI **Total Wali Murid** (chip "x% Terdaftar") & **Terhubung WhatsApp**; search nama/no. HP/nama siswa (+ NIS & NIK), filter kelas; tabel NO, Nama + email, No. WhatsApp/HP (`0812-8834-9910`), Anak yang Terhubung (chip "● Nama • 8B"), Aksi "Edit" + "Hubungi".

**Keputusan:** "x% Terdaftar" = persen yang punya akun; "Terhubung WhatsApp" = punya no. HP; "Hubungi" → `https://wa.me/62…`; pemetaan anak & hapus di modal Edit; NIK tidak tampil di tabel (tersamar di modal).

**Modal Tambah/Edit** (`TODO(desain)`): NIK (wajib 16 digit), nama, email, no. HP, hubungan, anak (autocomplete multi), centang "Buatkan akun login sekarang".

**Endpoint:** `GET/POST /api/admin/orang-tua`, `GET/PATCH/DELETE /api/admin/orang-tua/:id`, `POST /api/admin/orang-tua/:id/murid`, `DELETE /api/admin/orang-tua/:id/murid/:idMurid`, `GET /api/admin/murid/search?q=`.

**Aturan:** NIK unik 16 digit; email unik bila diisi; pasangan orang tua–murid unik; orang tua berakun aktif minimal 1 anak; hapus → relasi & pengajuan ikut terhapus, **akun ikut dihapus** (login memakai NIK, jadi akun tanpa data orang tua tidak bisa dipakai); log `KELOLA_ORANG_TUA`/`PEMETAAN_ORANG_TUA`. NIK tidak pernah masuk log.

**Kriteria:** 1 orang tua ↔ 2 anak beda kelas; hubungkan murid sama 2× → "Murid sudah terhubung"; cari via NIS/no. HP berhasil; KPI sesuai DB.

### Fase 8 — Admin: Kelola Akun ✅ selesai
**Desain** `Admin - Kelola Akun.png`: eyebrow "MANAJEMEN AKSES", judul "Kelola Akun Pengguna", tombol "+ Tambah Akun Baru"; KPI Total/Guru/Orang Tua/Admin; search, filter Role & Status; tabel "Daftar Akun Terdaftar" (chip "x dari N akun"): NO, Nama Pengguna (inisial + nama + "{email/username/NIK tersamar} • {keterangan}"), Role (teks), Terakhir Login ("Hari ini, 07:15 WIB"), Status (badge), Aksi "Edit" + "Reset Password".

**Keputusan:** keterangan guru "Guru Ampu"/"Guru Piket"/"Wali Kelas 7A"; orang tua "Wali Murid {kelas anak}"; admin → username. Hapus akun di modal Edit. "Real-time" = polling 60 detik.

**Endpoint:** `GET /api/admin/akun?search=&role=&status=&page=&limit=` (+ `ringkasan`), `POST /api/admin/akun` (ADMIN: buat profil; GURU: pilih guru tanpa akun; ORANG_TUA: pilih orang tua tanpa akun, login via NIK), `PATCH /api/admin/akun/:id`, `POST /api/admin/akun/:id/reset-password` (sandi sementara 12 karakter, `harus_ganti_password`), `DELETE /api/admin/akun/:id`.

**Aturan:** tidak boleh menonaktifkan/menghapus diri sendiri atau admin aktif terakhir; username unik 3–50 karakter, bukan 16 digit; password ≥ 8; log `BUAT_AKUN`/`UBAH_AKUN`/`RESET_PASSWORD`/`HAPUS_AKUN`; konfirmasi sebelum hapus/reset.

**Kriteria:** filter + search + paginasi benar; akun nonaktif tidak bisa login; reset password memaksa ganti; tidak bisa 2 akun untuk 1 guru.

### Fase 9 — Admin: Laporan
**Desain** `Laporan Presensi.png`: eyebrow "ARSIP & EKSPOR RESMI", judul "Laporan Presensi & Kedisiplinan"; kartu filter (Tipe Laporan, Pilih Kelas, Rentang Tanggal; "Unduh PDF", "Export Excel", "Tampilkan Laporan"); tabel "Pratinjau Rekapitulasi Per Rombel": NO, Kelas/Rombel, Jumlah Siswa, Hadir (%) + bar, Izin/Sakit (kasus), Terlambat (kasus, merah bila ≥ 5), Alfa, "Unduh Rincian".

**Tipe:** Rekap Kehadiran Bulanan (default), Keterlambatan, Aktivitas Sistem, **Pengajuan Izin** (tambahan, `TODO(desain)`).

**Endpoint:** `GET /api/admin/laporan/kehadiran`, `/kehadiran/export?format=pdf|xlsx`, `/kehadiran/:idKelas/rincian?format=`, `/keterlambatan`, `/aktivitas`, `/izin` (+ `/export`).

**Aturan:** agregasi SQL (`$queryRaw`/view), aturan bagian 4; filter diterapkan saat "Tampilkan Laporan".

**Kriteria:** angka cocok dengan data uji kecil yang dihitung manual (test); export sama dengan filter aktif.

### Fase 10 — Guru Ampu: Dashboard & Jadwal Mengajar
**Desain** `Guru Ampu - Dashboard.png`, `Guru Ampu - Jadwal Mengajar.png`.
- **Dashboard** (`/guru`): breadcrumb "PORTAL AKADEMIK / {nama}", judul "Dashboard Guru Ampu", "Selamat datang kembali, {nama}! …", chip tanggal. KPI: **Jadwal Mengajar Hari Ini** ("3 Sesi", "2 Selesai • 1 Mendatang"), **Kelas yang Diampu** ("6 Rombel", daftar rombel + jumlah siswa), **Absensi Belum Diisi** (merah, "Perlu pengisian untuk Kelas 9–B (Sesi 3)"). Kartu **Jadwal Pelajaran Hari Ini** (chip "Pekan Ke-n"): per sesi kotak "SESI 01", kelas, ruang, mapel, jam, jumlah siswa, badge status (bagian 4), tombol "Lihat Rekap" (selesai) / **"Buka Absensi"** (belum). Banner info di bawah. Kartu **Rekapitulasi Kehadiran** (persen, bar chart Sen–Jum pekan ini, legenda Hadir Tepat Waktu / Izin-Sakit / Alfa dengan jumlah siswa) — chart dibuat dengan div/SVG sederhana, tanpa library chart.
- **Jadwal Mengajar** (`/guru/jadwal`): eyebrow "TAHUN AKADEMIK …", judul "Jadwal Mengajar Mingguan"; KPI Agenda Hari Ini & Siswa Terjadwal (+ rata-rata kehadiran); filter tab hari **Semua Hari / Senin … Jum'at**, dropdown Rombel & Mapel; daftar sesi seperti dashboard.

**Endpoint:** `GET /api/guru/dashboard`, `GET /api/guru/jadwal?hari=&idKelas=&idMapel=`.

**Kriteria:** jadwal `guru.budi` sesuai seed; status sesi berubah sesuai jam (uji dengan jam tiruan di test service); "Absensi Belum Diisi" menghitung sesi yang sudah mulai tanpa record.

### Fase 11 — Guru Ampu: Absensi Pelajaran & Riwayat
**Desain** `Guru Ampu - Absensi Pelajaran.png`, `Guru Ampu - Riwayat Absensi.png`.
- **Absensi Pelajaran** (`/guru/absensi/:idJadwal?tanggal=`; menu sidebar membuka sesi aktif/terdekat hari ini): breadcrumb "Jadwal Mengajar > Input Presensi Sesi", chip tanggal + "Pekan Akademik Ke-n"; kartu kelas (ikon buku, "Kelas 8–B" + ikon gembok bila terkunci, sesi & jam, ruang + gedung, jumlah peserta); bar **Rekap Terkini** (Total, Hadir, Izin, Sakit, Alfa) + tombol **"Tandai Semua Hadir"**; tabel NO, NIS, Nama (avatar inisial + jenis kelamin), Opsi Presensi (4 tombol Hadir/Izin/Sakit/Alfa; baris non-hadir diberi latar warna); tombol "Batal / Kembali ke Jadwal" & **"Simpan Absensi"**.
- **Riwayat Absensi** (`/guru/riwayat`): breadcrumb, judul "Riwayat Absensi Pelajaran", tombol "Ekspor Rekap Excel" & "Unduh PDF"; filter Dari/Sampai Tanggal, Kelas, Reset, Terapkan Filter; tabel NO, Tanggal & Sesi (jam + "Jam 1–2"), Kelas, Rekap Hadir ("28 Hadir (93,3%)"), Izin/Sakit, Alfa, Aksi "Detail" (dialog daftar murid) + ikon cetak (PDF satu sesi).

**Endpoint:** `GET /api/guru/absensi/:idJadwal?tanggal=` (murid + status tersimpan + prefill izin), `PUT /api/guru/absensi/:idJadwal` `{ tanggal, entri: [{ idMurid, status }] }`, `GET /api/guru/riwayat?dari=&sampai=&idKelas=&page=`, `GET /api/guru/riwayat/:idJadwal/:tanggal`, `/riwayat/export?format=`.

**Aturan**
- Hanya guru pengampu jadwal itu yang boleh membuka/menyimpan (`kepemilikan.ts`); hari jadwal harus cocok dengan tanggal.
- Bisa dibuka mulai 10 menit sebelum jam mulai; bisa diubah sampai pukul 23.59 hari yang sama, setelah itu **terkunci** (ikon gembok, read-only) — `TODO(desain)`, Pertanyaan Terbuka #17.
- Simpan = upsert semua murid aktif rombel dalam satu transaksi; semua murid wajib punya status.
- Prefill: murid dengan pengajuan izin **disetujui** untuk tanggal itu → Izin/Sakit terpilih otomatis (Dispensasi → Izin) + keterangan kecil.
- Murid yang berubah menjadi **Alfa** → notifikasi `ALFA` ke akun orang tua (sekali per murid per hari). Log `SUBMIT_ABSENSI`.

**Kriteria:** simpan lalu buka ulang menampilkan status tersimpan; guru lain → 403; setelah hari berganti → terkunci; Alfa memunculkan notifikasi di akun orang tua demo; rekap riwayat cocok dengan data.

### Fase 12 — Guru Piket: Keterlambatan, Dashboard, Riwayat & Pembinaan
**Desain** `Guru Piket -Dashboard.png`, `Guru Piket - Catat Keterlambatan.png`, `Guru Piket - Riwayat & Pembinaan.png`.
- **Catat Keterlambatan** (`/piket/catat`): judul "Catat Keterlambatan Siswa", chip merah "Batas Masuk: 07.00 WIB" + chip tanggal. Kiri **Form Input Keterlambatan Cepat**: Nama Siswa (autocomplete nama/NIS), Kelas (terisi otomatis, terkunci), Timestamp (jam sekarang), kartu "Pembinaan Baca Buku Perpustakaan (20 Menit)" (timer 20:00), kartu "Status Tindak Lanjut Akumulasi" (akumulasi bulan ini murid terpilih; ≥ 3× arahan BK, ≥ 4× panggilan orang tua), tombol **"Simpan & Mulai Timer (20m)"**, tautan "Reset Form". Kanan **Antrean Pencatatan & Pembinaan Hari Ini** (chip "x Berjalan", "y Selesai"): per murid nama, kelas, jam tiba, chip "Telat n×", chip tindak lanjut, countdown + tombol "Selesai", atau "Pembinaan Selesai" + "Otomatis 00:00"/"Disubmit piket".
- **Dashboard** (`/piket`): judul "Dashboard Guru Piket", tombol "+ Catat Siswa Terlambat"; KPI **Terlambat Hari Ini** (merah, "Batas toleransi masuk: 07.00 WIB") & **Sedang Pembinaan (20 Mnt)** (ungu); kartu **Keterlambatan Terbaru Hari Ini** (search, filter tingkat, daftar + badge status/countdown, "Lihat Semua Log Gerbang →"); kartu **Pembinaan Perpus (20 Mnt)** (aturan pembinaan, daftar countdown + progress + tombol "Selesaikan", "Riwayat Pembinaan Hari Ini ›").
- **Riwayat & Pembinaan** (`/piket/riwayat`): dropdown bulan, "Ekspor Spreadsheet", "Ekspor PDF"; KPI Total Catatan (bulan), Sedang Pembinaan, Pembinaan Selesai, Perlu Tindak Lanjut BK/Ortu; search, filter kelas, tab status (Semua / Sedang Pembinaan / Pembinaan Selesai / Arahan BK ≥3× / Panggilan Ortu ≥4×); tabel Siswa & Kelas, Tanggal & Jam Tiba, Akumulasi, Pembinaan (progress/"Tuntas (20:00)"), Status & Tindak Lanjut, Aksi "Detail".

**Endpoint:** `GET /api/piket/dashboard`, `GET /api/piket/murid/cari?q=` (+ akumulasi bulan ini), `POST /api/piket/keterlambatan` `{ idMurid, catatan? }` (jam = sekarang dari server), `PATCH /api/piket/keterlambatan/:id/selesai`, `GET /api/piket/keterlambatan/hari-ini`, `GET /api/piket/riwayat?bulan=&idKelas=&status=&search=&page=`, `/riwayat/export?format=`, `GET /api/waktu` (jam server untuk timer).

**Aturan**
- Akses portal: guru yang punya `jadwal_piket`; **mencatat** hanya pada hari piketnya (selain itu tombol nonaktif + pesan).
- Hanya boleh mencatat setelah `BATAS_MASUK`; satu catatan per murid per hari (UNIQUE); murid nonaktif ditolak.
- Timer di frontend dihitung dari `pembinaan_mulai` + selisih jam server (`useWaktuServer`), bukan dari jam laptop; status selesai otomatis dihitung di backend (bagian 4), tanpa cron.
- Simpan → notifikasi `TERLAMBAT` ke akun orang tua; log `CATAT_KETERLAMBATAN`.

**Kriteria:** catat murid → muncul di antrean dengan countdown; "Selesai" mengubah status; setelah 20 menit status otomatis selesai (test service dengan waktu tiruan); duplikat hari yang sama → error jelas; akumulasi & tindak lanjut sesuai ambang; orang tua demo menerima notifikasi.

### Fase 13 — Orang Tua: Dashboard, Kehadiran & Presensi, Riwayat
**Desain** `Orang Tua Dashboard.png`, `MOBILE VIEWPORT CONTAINER_ 390px x 844px.png`, `Orang Tua - Kehadiran & Presensi(-1).png`, `Orang Tua - Riwayat Presensi(-1).png`.
- **Dashboard** (`/orang-tua`): eyebrow "PORTAL ORANG TUA / DASHBOARD UTAMA", judul, tombol "+ Ajukan Izin / Sakit"; KPI **Status Kehadiran Hari Ini** ("Hadir di 3 dari 4 jam pelajaran"), **Ringkasan Bulan Ini** ("95,5% Hadir", "18 Hadir • 1 Izin • 0 Sakit • 0 Alpa"), **Catatan Keterlambatan** ("0 Kali"); kartu **Status Kehadiran Per Jam Pelajaran Hari Ini** (chip kelas, chip "Real-Time", legenda warna, daftar "Jam ke-1 07:15–07:55", mapel, guru, badge status, "Dicatat 07:18 WIB"; "Lihat Detail Presensi Harian →"); **Akses Cepat Orang Tua** (Ajukan Izin, Cek Riwayat, Notifikasi Kehadiran Real-Time); **Notifikasi & Aktivitas Terbaru** (chip "Live").
- **Kehadiran & Presensi** (`/orang-tua/kehadiran?tanggal=`): pemilih tanggal (default hari ini), tombol "+ Ajukan Izin"; kartu murid (inisial, nama, kelas, NIS, "Tiba: 07:14 WIB", badge status harian, "Terpantau 5 dari 6 jam"); legenda kode warna; tabel **Presensi Per Jam Pelajaran** (Jam & Waktu, Mapel, Guru Ampu, Waktu Input, Status; klik baris → detail di bawah); kartu kanan **Log Gerbang & Keterlambatan** (timestamp tiba, info pembinaan), **Verifikasi Dua Jalur Absensi** (jalur guru ampu vs jalur guru piket + kesimpulan), **Tindak Lanjut Cepat** (Pengajuan Izin, Riwayat Presensi).
- **Riwayat Presensi** (`/orang-tua/riwayat?bulan=`): dropdown bulan; KPI Hadir (x% dari n hari efektif), Hadir Terlambat, Izin, Tidak Hadir; filter chip status + search; tabel Tanggal, Ringkasan Jam, Status; panel kanan **Rincian Jam Pelajaran Harian** untuk baris terpilih.
- **Mobile:** bottom nav; kartu murid di atas (nama, kelas, NIS, wali kelas, badge Aktif); daftar berbentuk kartu sesuai mockup mobile.

**Endpoint:** `GET /api/orang-tua/anak`, `GET /api/orang-tua/anak/:idMurid/dashboard`, `/anak/:idMurid/kehadiran?tanggal=`, `/anak/:idMurid/riwayat?bulan=`, `/anak/:idMurid/riwayat/:tanggal`, `GET /api/orang-tua/aktivitas?idMurid=` (gabungan notifikasi + record presensi terbaru).

**Aturan:** semua endpoint cek kepemilikan (`kepemilikan.ts`: murid harus terhubung ke orang tua yang login) → 403/404 bila bukan; orang tua dengan > 1 anak memakai **pemilih anak** di header (`TODO(desain)`, anak terpilih disimpan di `localStorage`); polling 30 detik pada halaman hari ini; "hari efektif" = hari sekolah yang punya record presensi.

**Kriteria:** orang tua demo melihat 2 anak & bisa berganti; akses murid lain → 403; status per jam, "Hadir Terlambat", dan ringkasan bulan cocok dengan seed; tampilan 390px cocok mockup mobile.

### Fase 14 — Pengajuan Izin & Verifikasi Wali Kelas
**Desain** `Orang Tua - Pengajuan Izin(-1).png`.
- **Orang tua** (`/orang-tua/izin`): kartu murid; **Jenis Permohonan** (Sakit / Izin Keluarga / Dispensasi, kartu pilihan); Tanggal Mulai & Selesai; Alasan (maks 250, penghitung); **Unggah Surat Keterangan** (PDF/JPG/PNG maks 5 MB, "Pilih File"/"Hapus"); "Batal / Reset" & **"Kirim Permohonan Izin"**. Kanan **Status Permohonan Terakhir** (jenis, tanggal, badge Menunggu Verifikasi/Disetujui/Ditolak, nama lampiran; klik → detail + catatan verifikasi); kartu **Regulasi & Bantuan Piket** (teks aturan + kontak pos piket dari konfigurasi).
- **Wali kelas** (`/guru/verifikasi-izin`, `TODO(desain)`, gaya tabel Guru Ampu): daftar pengajuan murid rombelnya (filter status), buka lampiran, **Setujui** / **Tolak** + catatan.
- **Admin** (`/admin/izin`, `TODO(desain)`): daftar semua pengajuan; admin bisa memverifikasi bila rombel tidak punya wali kelas berakun.

**Endpoint:** `GET/POST /api/orang-tua/izin` (multipart), `GET /api/izin/:id/lampiran` (cek akses: orang tua pemilik, wali kelas murid, admin), `GET /api/guru/izin?status=`, `PATCH /api/guru/izin/:id` `{ status, catatan }`, `GET /api/admin/izin`, `PATCH /api/admin/izin/:id`.

**Aturan**
- Tanggal selesai ≥ mulai; tidak boleh mundur lebih dari 7 hari; tidak boleh tumpang tindih dengan pengajuan lain yang menunggu/disetujui untuk murid yang sama.
- Sakit > 2 hari **wajib** lampiran; selain itu opsional.
- File disimpan di `backend/uploads/izin/<uuid>.<ext>` (nama acak, cek tipe MIME & ukuran), tidak bisa diakses publik.
- Ajukan → notifikasi `PENGAJUAN_IZIN_BARU` ke wali kelas (atau admin); verifikasi → `IZIN_DISETUJUI`/`IZIN_DITOLAK` ke orang tua; log `AJUKAN_IZIN`/`VERIFIKASI_IZIN`.
- Disetujui → prefill di Absensi Pelajaran (Fase 11). Bila absensi hari itu sudah tersimpan sebagai Alfa, status **tidak** diubah otomatis; wali kelas mendapat peringatan untuk menghubungi guru ampu (`TODO(desain)`).

**Kriteria:** kirim dengan lampiran → muncul di daftar orang tua & wali kelas; file > 5 MB/tipe salah ditolak; wali kelas lain tidak bisa melihat; setujui → notifikasi orang tua + prefill absensi; lampiran tidak bisa diunduh tanpa login.

### Fase 15 — Penyempurnaan menyeluruh
1. Empty state, skeleton loading, toast sukses/gagal di semua aksi.
2. Responsif: Orang Tua & Login sesuai mockup mobile 390px; Admin/Guru/Piket rapi minimal 768px (sidebar jadi drawer).
3. Aksesibilitas dasar: label input, fokus terlihat, kontras badge, `aria-label` tombol ikon.
4. Bandingkan setiap halaman dengan mockup di 1440px & 390px, catat selisih yang tersisa.
5. Performa: cek query lambat (indeks), paginasi semua daftar, batasi polling saat tab tidak aktif (`document.visibilityState`).
6. Keamanan: header keamanan dasar, batas ukuran body, sanitasi nama file, cek ulang semua endpoint memakai `requireRole` + kepemilikan, CORS produksi.
7. Test otomatis: auth, kelola akun, simpan absensi, keterlambatan/pembinaan, kepemilikan orang tua, pengajuan izin (service + endpoint).
8. **Mode demo untuk uji coba/kuesioner** (diusulkan user; keputusan (a) & (b) sudah dijawab — dikerjakan di Fase 15):
   - Saklar `MODE_DEMO=true` di `.env` **hanya untuk server uji coba** (bawaan mati; lokal & versi sekolah tetap memakai aturan asli). Pengecekan di satu tempat (`lib/jamPelajaran.ts`), aturan bisnis tidak diubah.
   - Saat aktif: guru piket boleh mencatat keterlambatan di hari & jam apa pun (timer 20 menit tetap berjalan); guru ampu boleh mengisi absensi sesi kapan saja; banner "Mode Demo — aturan jam sekolah dinonaktifkan".
   - Akun demo khusus penguji (mis. `demo.piket` = guru piket + guru ampu, dan satu orang tua demo) agar `guru.budi` tetap untuk menguji aturan asli. Password demo server uji coba diganti (yang di CLAUDE.md publik).
   - Data uji tetap segar: seed ulang database demo (Neon) secara manual sebelum setiap sesi uji — sekaligus membersihkan isian penguji sebelumnya.
   - Penguji memakai akun bersama → saling melihat/mengubah data (mis. murid yang sudah dicatat terlambat penguji lain ditolak 409); jelaskan di petunjuk pengujian.
   - **Keputusan user (a):** ya — demo tetap bisa dipakai Sabtu & Minggu (mode demo menampilkan jadwal hari Jumat pada akhir pekan).
   - **Keputusan user (b):** seed ulang **manual** sebelum sesi uji (tanpa jadwal otomatis). Sediakan satu perintah yang mudah dijalankan user dari cmd + langkahnya di panduan pengujian.
   - **Keputusan user (c):** di mode demo, absensi sesi tanggal yang sudah lewat juga bisa dibuka & diubah (tombol "Buka Absensi" tampil untuk sesi lewat yang belum diabsen); tanggal mendatang tetap belum dibuka. `demo.piket` mengajar 4 sesi setiap hari Senin–Jumat di sebanyak mungkin kelas berbeda — seed hanya menukar guru pada sesi mapel yang sama di slot yang sama (14 kelas, karena mapelnya hanya ada di 21 kelas dan satu guru tidak bisa mengajar dua kelas di jam yang sama).

### Fase 16 — Dokumentasi & rilis
1. `README.md` + `docs/` (arsitektur, api, instalasi, pengujian, **panduan pengguna** per peran dengan screenshot).
2. `prisma/seed-produksi.ts`: hanya membuat tahun ajaran aktif & 1 akun admin dari `ADMIN_USERNAME`/`ADMIN_PASSWORD` (wajib ganti saat login pertama). Data induk masuk lewat Sinkronisasi.
3. Build produksi: `docker-compose.prod.yml` (PostgreSQL + backend Node + nginx menyajikan `frontend/dist` dan mem-proxy `/api`), volume untuk data DB & `uploads/`, variabel lingkungan produksi (`NODE_ENV=production`, `JWT_SECRET` kuat, `FRONTEND_URL`).
4. Skrip backup harian database & folder `uploads/` (`pg_dump`), panduan restore.
5. Uji penerimaan akhir bersama sekolah dengan checklist semua kriteria fase; perbaikan temuan.
6. Target hosting (server sekolah/VPS/cloud) mengikuti Pertanyaan Terbuka #22.

---

## 6. Ringkasan rute frontend

| Rute | Akses | Halaman |
|---|---|---|
| `/login` | publik | Login |
| `/ganti-password` | semua role | Ganti Password |
| `/admin` · `/admin/data` · `/admin/orang-tua` · `/admin/akun` · `/admin/laporan` · `/admin/izin` | ADMIN | Panel Admin |
| `/guru` · `/guru/jadwal` · `/guru/absensi/:idJadwal` · `/guru/riwayat` · `/guru/verifikasi-izin` | GURU (verifikasi: wali kelas) | Portal Guru Ampu |
| `/piket` · `/piket/catat` · `/piket/riwayat` | GURU dengan jadwal piket | Portal Guru Piket |
| `/orang-tua` · `/orang-tua/kehadiran` · `/orang-tua/riwayat` · `/orang-tua/izin` | ORANG_TUA | Portal Orang Tua |

---

## 7. Keputusan default (dipakai sampai desain/tim memutuskan lain)

1. Role hanya `ADMIN`, `GURU`, `ORANG_TUA`. Guru Piket ditentukan dari `jadwal_piket`; wali kelas dari `kelas.id_wali_kelas`.
2. Guru & admin login pakai **username**, orang tua pakai **NIK**. Satu input "Username / NIK".
3. Zona waktu `Asia/Jakarta`; jam ditampilkan dengan akhiran "WIB".
4. Data hasil sinkronisasi tidak dihapus, hanya `aktif = false`. Murid selalu dari data sekolah (tidak ada tambah/ubah manual).
5. Bagian tanpa desain mengikuti gaya mockup terdekat dan ditandai `TODO(desain)`.
6. **"Real-time" / "Live Update"** = polling HTTP: 30 detik untuk halaman hari-ini Orang Tua & Guru, 60 detik untuk dashboard admin & lonceng notifikasi; timer pembinaan berjalan di browser berdasarkan jam server. Tidak ada Socket.IO.
7. **Notifikasi** hanya di dalam aplikasi (lonceng). WhatsApp/Email belum dikerjakan (Pertanyaan Terbuka #13).
8. Hari sekolah **Senin–Jumat**, jadwal bel di `lib/jamPelajaran.ts` (jam ke-1 07:15, 40 menit per JP), batas masuk 07:00, pembinaan 20 menit, ambang BK 3× & orang tua 4× per bulan.
9. Dispensasi dicatat sebagai **Izin** di absensi pelajaran.

---

## 8. Pertanyaan terbuka (perlu jawaban tim/desainer)

1. ~~Desain halaman "Data Orang Tua"~~ → sudah ada.
2. **Tombol/alur sinkronisasi** tidak ada di desain mana pun. Manual (tombol) atau otomatis terjadwal (mis. tiap 06:00)? Di mana status sinkronisasi terakhir ditampilkan?
3. **Sumber sinkronisasi "website sekolah"**: API (format, autentikasi), ekspor CSV/Excel, atau akses database? Termasuk jadwal pelajaran & jadwal piket?
4. **Aturan status harian** (prioritas Alfa → Sakit → Izin → Hadir) perlu dikonfirmasi; juga apakah murid Hadir Terlambat dihitung "hadir" di persentase.
5. **Semester**: semua mockup menulis "T.A. 2026/2027 • Semester **Genap**" untuk November (biasanya Ganjil); "Pekan Ke-12" (dashboard) vs "Pekan Akademik Ke-14" (absensi) juga tidak konsisten. Kapan tanggal mulai semester?
6. **Font**: Login lama memakai Poppins; mockup Login baru, Guru, dan Orang Tua tampak memakai font lain (mirip Plus Jakarta Sans). Font mana yang final?
7. **KPI Data Orang Tua**: "100% Terdaftar" persen dari apa, dan "Terhubung WhatsApp" dihitung dari apa?
8. Label **"Wali Kelas 8A"** untuk akun orang tua di Kelola Akun rancu dengan wali kelas (guru). Usul: "Wali Murid 8A".
9. **Lonceng notifikasi admin**: notifikasi apa yang ditampilkan untuk admin?
10. **Format PDF resmi**: perlu kop surat/format baku sekolah?
11. **Ambang** status "Optimal" kehadiran dan badge merah "Terlambat" di Laporan.
12. **Jadwal bel resmi**: mockup Orang Tua jam ke-1 07:15–07:55 (40 menit), mockup Guru Ampu sesi 07:00–08:20. ~~Sekolah 5 atau 6 hari?~~ → **5 hari (Senin–Jumat)**, dikonfirmasi user. Masih terbuka: berapa jam pelajaran per hari?
13. **Saluran notifikasi**: Dashboard Guru menyebut "Notifikasi **WhatsApp** Orang Tua", Dashboard Orang Tua menyebut "Web & **Email**". Mana yang wajib, dan dengan layanan apa (biaya API WhatsApp/SMTP)?
14. **Identitas login orang tua**: mockup Login menulis contoh "email / NIS", rencana memakai **NIK**. Mana yang dipakai?
15. **"Lupa kata sandi?"**: tanpa email, reset dilakukan Tata Usaha. Nomor/kontak bantuan Tata Usaha yang ditampilkan?
16. **Verifikasi izin**: siapa yang menyetujui (wali kelas, guru piket, atau keduanya)? Mockup memakai status "Disetujui" dan "Terverifikasi" — apa bedanya? Apakah Dispensasi perlu status absensi tersendiri?
17. **Batas waktu ubah absensi** oleh guru ampu (gembok di mockup): sampai akhir hari, akhir sesi, atau tidak dibatasi?
18. **Portal Guru Piket**: boleh diakses di luar hari piket? Apakah tindak lanjut BK/panggilan orang tua perlu ditandai "sudah ditangani"?
19. **Orang tua dengan > 1 anak**: pemilih anak tidak ada di mockup. Di mana posisinya?
20. **Jurnal mengajar**: sub-judul Absensi Pelajaran menyebut "jurnal kegiatan belajar mengajar", tapi tidak ada isian. Perlu kolom materi/catatan per sesi?
21. **Hari libur & hari efektif** ("82,4% dari 17 hari efektif"): perlu kalender libur yang dikelola admin?
22. **Hosting rilis**: server sekolah, VPS, atau cloud? Domain?
23. **Kontak pos piket** "(021) 765-8812" & alamat sekolah di mockup — data resmi atau contoh?
24. **"Ingat perangkat ini"** di Login: berapa lama sesi diingat (default rencana 30 hari)?

---

## 9. Ringkasan endpoint per modul

| Modul | Prefix | Role |
|---|---|---|
| auth | `/api/auth` | publik / semua |
| umum | `/api/publik/ringkasan`, `/api/tahun-ajaran/aktif`, `/api/notifikasi`, `/api/waktu`, `/api/izin/:id/lampiran` | publik / semua |
| admin | `/api/admin/*` | ADMIN |
| laporan | `/api/admin/laporan/*` | ADMIN |
| guru-ampu | `/api/guru/*` | GURU |
| guru-piket | `/api/piket/*` | GURU + jadwal piket |
| orang-tua | `/api/orang-tua/*` | ORANG_TUA (+ kepemilikan) |

Detail request/response ditulis di `docs/api.md` saat fase masing-masing dikerjakan.

---

## 10. Perubahan skema dari ERD proposal (salin ke `REVISI_ERD.md`)

**Fase 2 (disetujui):** `murid.jenis_kelamin` (enum `jenis_kelamin`, nullable); `kelas.id_wali_kelas` (FK guru, nullable). Ditolak: email/jabatan admin, `kode_sumber` murid.

**Rencana lengkap (desain Guru Ampu, Guru Piket, Orang Tua):**
| Perubahan | Alasan (desain) |
|---|---|
| `guru.nip` (unik, nullable) | Profil sidebar Guru Ampu & Guru Piket menampilkan NIP |
| Tabel `tahun_ajaran` + enum `semester` | Chip "T.A. 2026/2027 • Semester …", "Pekan Ke-n", periode riwayat |
| `jadwal.jam_ke_mulai`, `jadwal.jam_ke_selesai` | Label "Jam ke-1", "Jam 1–2" di Guru Ampu & Orang Tua |
| `absensi_harian`: kolom `pembinaan` (teks) diganti `pembinaan_mulai`, `pembinaan_diselesaikan_pada`, `catatan` | Timer pembinaan perpustakaan 20 menit, "Selesaikan", "Otomatis 00:00" vs "Disubmit piket" |
| Tabel `pengajuan_izin` + enum `jenis_izin`, `status_pengajuan` | Halaman Pengajuan Izin & Sakit (jenis, tanggal, alasan ≤ 250, lampiran ≤ 5 MB, status verifikasi) |
| `notifikasi`: `id_orang_tua` → `id_akun`, `id_murid` opsional, tambah `judul`, `tautan`; enum `jenis_notifikasi` + `PENGAJUAN_IZIN_BARU`, `IZIN_DISETUJUI`, `IZIN_DITOLAK` | Lonceng notifikasi di semua portal (orang tua & guru) |
| Enum `jenis_aktivitas` + `SUBMIT_ABSENSI`, `CATAT_KETERLAMBATAN`, `AJUKAN_IZIN`, `VERIFIKASI_IZIN` | Log aktivitas lintas portal (Dashboard & Laporan admin) |
| Indeks `absensi_pelajaran(id_jadwal, tanggal)` | Status sesi & riwayat per sesi Guru Ampu |
