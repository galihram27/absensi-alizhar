# Rencana Pengembangan — Login & Panel Admin

**Proyek:** Sistem Monitoring Orang Tua & Absensi Real-Time — SMP Al-Izhar Pondok Labu
**Cakupan tahap ini:** Halaman Login + seluruh Panel Admin (Dashboard, Pengelolaan Data, Data Orang Tua, Kelola Akun, Laporan)
**Dokumen ini ditujukan untuk:** agent Claude Code di VS Code. Kerjakan fase demi fase, berurutan. Jangan lanjut ke fase berikutnya sebelum kriteria penerimaan fase sekarang terpenuhi.

> Sumber: Proposal v1.1 (16 Nov 2026) dan desain UI (frame Login, Dashboard Admin, Pengelolaan Data, Kelola Akun, Laporan).
> Skema database: lihat `REVISI_ERD.md` dan `schema.prisma` di folder yang sama. **Pakai `schema.prisma` itu sebagai sumber kebenaran.**

---

## 0. Aturan kerja untuk agent

1. Bahasa UI: **Bahasa Indonesia** (semua label, pesan error, toast).
2. Kode, nama variabel, dan nama file dalam bahasa Inggris boleh, tapi **nama tabel/kolom database mengikuti `schema.prisma`** (bahasa Indonesia, snake_case lewat `@map`).
3. Jangan pernah memakai data nyata murid/orang tua. Seed hanya data sintetis.
4. Setiap fase diakhiri dengan: `npx tsc --noEmit` dan test yang relevan lulus. Commit per fase dengan pesan yang jelas.
5. Jika desain tidak menjelaskan sesuatu, ikuti bagian **"Keputusan default"** di akhir dokumen, dan tandai di kode dengan komentar `// TODO(desain): ...`.
6. Jangan mengerjakan modul Guru Ampu, Guru Piket, atau Orang Tua selain yang disebut di dokumen ini (cukup halaman placeholder setelah login).
7. **Patuhi struktur modul & lapisan** di bagian 1 dan 2: kode per aktor di `modules/`, route tidak berisi logika, controller tidak memanggil Prisma langsung, query database hanya ada di repository. Lapisan cukup berupa **fungsi biasa yang di-export** (tanpa class, tanpa dependency injection). Jangan menambah library di luar yang tercantum di bagian 1 tanpa alasan kuat.

---

## 1. Stack & arsitektur (layered)

Satu repository `absensi-alizhar/` berisi `frontend/` (tampilan), `backend/` (API), dan `docs/` (dokumentasi). Frontend dan backend punya `package.json` sendiri dan dijalankan di terminal masing-masing. Tidak ada monorepo/paket bersama, tidak ada Socket.IO.

```
Browser (React)  ──HTTP/JSON──▶  Express API  ──Prisma──▶  PostgreSQL
   frontend/                         backend/
```

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Frontend | React + TypeScript + Vite + Tailwind CSS + **shadcn/ui** | Komponen dasar (Button, Input, Table, Dialog, Select, Badge) dari shadcn/ui di `components/ui/` |
| Routing | React Router | |
| Panggil API | `axios` (satu instance di `src/lib/api.ts`), dibungkus per fitur di `src/services/` | Data diambil dengan `useEffect` + `useState` biasa |
| Backend | Node.js 20 + Express + TypeScript | **Modul per aktor**, tiap modul berlapis: routes → controller → service → repository → Prisma |
| Database | PostgreSQL + Prisma ORM | |
| Auth | Password di-hash **bcrypt**, sesi pakai **JWT di cookie httpOnly** | |
| Validasi input | `zod` di backend saja | Frontend cukup validasi sederhana (wajib diisi) |
| Testing | Vitest + Supertest untuk endpoint penting (auth, akun) | Frontend dites manual pakai checklist |

### Modul & lapisan backend

Kode backend dikelompokkan **per aktor** di `src/modules/` (`auth`, `admin`, `guru-ampu`, `guru-piket`, `orang-tua`, `laporan`). Di dalam setiap modul, satu fitur dipecah menjadi beberapa file berlapis:

```
Request ─▶ *.routes.ts ─▶ middleware ─▶ *.controller.ts ─▶ *.service.ts ─▶ *.repository.ts ─▶ Prisma ─▶ PostgreSQL
                                          (HTTP)          (aturan bisnis)   (query DB)
```

| File | Tugas | Tidak boleh |
|---|---|---|
| `*.routes.ts` | Daftar URL + method, pasang middleware & validasi, arahkan ke controller | Berisi logika |
| `*.schema.ts` | Skema zod untuk body/query endpoint | |
| `*.controller.ts` | Baca `req` (params, query, body, `req.user`), panggil service, kirim `res.status().json()` | Memanggil Prisma langsung |
| `*.service.ts` | Aturan bisnis: cek NIK/username, hash password, aturan "admin terakhir", hitung laporan, proses sinkronisasi, catat log aktivitas | Mengenal `req`/`res` |
| `*.repository.ts` | Semua query Prisma (findMany, upsert, transaksi, `$queryRaw` laporan) | Berisi aturan bisnis |

Folder bersama di luar modul:
- `middleware/` → `requireAuth` (cek cookie JWT), `requireRole('ADMIN')`, `validate(schema)`, `errorHandler`, `rateLimit` (untuk login).
- `lib/` → `prisma.ts` (Prisma client), `waktu.ts` (tanggal/jam Asia/Jakarta), `kepemilikan.ts` (cek data milik orang tua/guru yang login, dipakai tahap berikutnya), `AppError.ts`, `asyncHandler.ts`, `nik.ts` (cek & samarkan NIK), `paginasi.ts`.

Error bisnis dilempar dari service sebagai `new AppError(404, "Akun tidak ditemukan")`, lalu diubah jadi respons JSON oleh `middleware/errorHandler.ts`.

**Contoh alur: `GET /api/admin/akun?role=GURU&page=1`**
1. `modules/admin/akun.routes.ts` → `router.get('/akun', requireAuth, requireRole('ADMIN'), validate(listAkunQuery), akunController.list)`
2. `akunController.list` memanggil `akunService.listAkun(filter)`.
3. `akunService.listAkun` memanggil `akunRepository.findMany(...)` dan `akunRepository.count(...)`, lalu memetakan hasil (nama dari profil, NIK disamarkan).
4. `akunRepository` menjalankan `prisma.akun.findMany({ where, include, skip, take })`.
5. Controller mengirim `{ data, total, page, limit }`.

**Contoh alur: `POST /api/auth/login`**
`auth.routes` → `rateLimit` → `validate(loginSchema)` → `authController.login` → `authService.login(identifier, password)` (tentukan NIK atau username, cek status, `bcrypt.compare`, buat JWT, catat log) → `authRepository` → controller set cookie dan kirim profil.

### Frontend
- `pages/` dikelompokkan mengikuti Struktur Navigasi proposal: `publik/` (landing, login, ganti password), `admin/`, `guru-ampu/`, `guru-piket/`, `orang-tua/`.
- `routes.tsx` berisi semua route + guard per peran (`ProtectedRoute` dengan daftar role yang boleh).
- Halaman → `services/` (fungsi panggil API per fitur, mis. `akunService.list()`) → `lib/api.ts` (axios). Halaman tidak memanggil axios langsung. Data diambil dengan `useEffect` + `useState`.
- `components/ui/` untuk komponen shadcn/ui, `components/layout/` untuk sidebar admin, bottom navigation (orang tua, mobile), dan header.

### Identitas visual (dari desain)
- Font: **Poppins** (Google Fonts) — judul bold, isi regular.
- Hijau utama sidebar/tombol: proposal menyebut `#1E6B3A`; di desain sidebar tampak ±`#277A45` dan tombol Login ±`#2E7D1A`. **Ambil hex pasti dari Figma** sebelum finalisasi; sementara pakai token `primary` = `#277A45`.
- Latar area kerja: `#F4F6F8` (abu terang). Kartu: putih, `rounded-xl`, bayangan halus.
- Kartu statistik dashboard punya **aksen garis atas berwarna**: hijau `#7CF05A`-ish, ungu `#B45CF5`-ish, merah `#F25C5C`-ish.
- Badge role: **Guru = biru muda**, **Orang Tua = oranye muda**, **Admin = ungu/pink muda**. Badge status **Aktif = hijau muda**.

Simpan semua warna sebagai token di `tailwind.config.ts` / variabel CSS shadcn (`primary`, `surface`, `accent-green`, `accent-purple`, `accent-red`, `badge-*`), jangan hardcode di komponen.

---

## 2. Struktur folder

```
absensi-alizhar/
├── frontend/                       # tampilan website (React + Vite)
│   ├── src/
│   │   ├── pages/                  # mengikuti Struktur Navigasi proposal
│   │   │   ├── publik/             # landing, login, ganti password
│   │   │   ├── admin/              # dashboard, pengelolaan data, data orang tua, kelola akun, laporan
│   │   │   ├── guru-ampu/          # (tahap berikutnya, sementara placeholder)
│   │   │   ├── guru-piket/         # (tahap berikutnya, sementara placeholder)
│   │   │   └── orang-tua/          # (tahap berikutnya, sementara placeholder)
│   │   ├── components/
│   │   │   ├── ui/                 # komponen shadcn/ui
│   │   │   └── layout/             # sidebar, bottom navigation, header
│   │   ├── services/               # fungsi pemanggilan API per fitur
│   │   ├── lib/                    # api client (axios), format tanggal, AuthContext
│   │   ├── assets/                 # logo & foto login (ekspor dari Figma)
│   │   ├── routes.tsx              # route & guard per peran
│   │   └── main.tsx
│   ├── index.html
│   └── package.json
├── backend/                        # server & API (Express + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma           # salin dari file schema.prisma di folder rencana ini
│   │   ├── migrations/
│   │   ├── seed.ts                 # data sintetis
│   │   └── data-sinkronisasi.json  # contoh data "dari website sekolah"
│   ├── src/
│   │   ├── modules/                # satu modul per aktor
│   │   │   ├── auth/               # login, logout, me, ganti password
│   │   │   ├── admin/              # dashboard, data-sekolah, sinkronisasi, orang-tua, akun
│   │   │   ├── guru-ampu/          # (tahap berikutnya)
│   │   │   ├── guru-piket/         # (tahap berikutnya)
│   │   │   ├── orang-tua/          # (tahap berikutnya)
│   │   │   └── laporan/            # rekap kehadiran, keterlambatan, aktivitas, export
│   │   ├── middleware/             # requireAuth, requireRole, validate, errorHandler, rateLimit
│   │   ├── lib/                    # prisma client, waktu, kepemilikan data, AppError, nik
│   │   ├── app.ts                  # merangkai middleware & routes
│   │   └── server.ts               # HTTP server (app.listen)
│   ├── tests/                      # Vitest + Supertest
│   └── package.json
├── docs/
│   ├── arsitektur.md
│   ├── api.md
│   ├── instalasi.md
│   └── pengujian.md
├── docker-compose.yml
├── .env.example
└── README.md
```

**Isi modul `admin/`** (contoh pola file untuk modul lain):
```
modules/admin/
├── admin.routes.ts            # gabungkan semua router admin di /api/admin
├── dashboard.controller.ts / dashboard.service.ts / dashboard.repository.ts
├── data-sekolah.controller.ts / .service.ts / .repository.ts / .schema.ts
├── sinkronisasi.controller.ts / .service.ts / .repository.ts
├── orang-tua.controller.ts / .service.ts / .repository.ts / .schema.ts
└── akun.controller.ts / .service.ts / .repository.ts / .schema.ts
```

**Dibuang dari contoh struktur awal** karena tidak dibutuhkan di tahap ini: `realtime/` + Socket.IO, `shared/` (zod cukup di backend), mailer, halaman aktivasi akun & lupa password via email (orang tua login pakai NIK, reset password dilakukan admin), dan TanStack Query (cukup `useEffect` + axios).

## 3. Fase pengerjaan

### Fase 1 — Fondasi proyek
**Tugas**
1. Buat folder `backend/` dan `frontend/` sesuai struktur di atas. TypeScript `strict: true` di keduanya.
2. `docker-compose.yml` dengan PostgreSQL 15 (db `pppl_absensi`, port 5432). Boleh juga pakai PostgreSQL yang sudah terpasang di laptop.
3. `.env.example` di root (disalin ke `backend/.env`): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=8h`, `FRONTEND_URL=http://localhost:5173`, `PORT=4000`.
4. Backend: Express + `cors` (origin = `FRONTEND_URL`, `credentials: true`), `cookie-parser`, `express.json()`, satu error handler sederhana yang mengirim `{ message }`, endpoint `GET /api/health`.
5. Frontend: Vite + React + Tailwind + font Poppins + token warna; proxy Vite `/api` → `http://localhost:4000`.
6. Script: `backend` → `npm run dev` (tsx watch), `npm run seed`, `npm test` (`vitest run`, file test di `backend/tests/`; test service boleh memakai repository yang di-mock dengan `vi.mock`). Inisialisasi shadcn/ui di frontend (`npx shadcn@latest init`) dengan warna primary dari token (bagian Identitas visual); `frontend` → `npm run dev`, `npm run build`.

**Kriteria penerimaan**
- `cd backend && npm run dev` jalan di :4000, `cd frontend && npm run dev` jalan di :5173.
- `GET /api/health` → `200 { status: "ok" }`.
- `npx tsc --noEmit` lulus di kedua folder.

### Fase 2 — Database & seed
**Tugas**
1. Salin `schema.prisma` dari folder rencana ini ke `backend/prisma/`. Jalankan `prisma migrate dev --name init`.
2. `seed.ts` (data sintetis, idempoten):
   - 1 admin: username `admin`, password `Admin123!`, nama "Jonathan".
   - 27 kelas: 7A–7I, 8A–8I, 9A–9I dengan `tingkat` 7/8/9.
   - ±10 mapel, ±10 ruang, ±25 guru (beberapa punya akun, beberapa juga punya `jadwal_piket`).
   - ±336 murid dengan NIS unik (mis. `2026001`…), tersebar ke kelas.
   - ±25 orang tua dengan NIK 16 digit dummy yang unik (mis. `3171000000000001`…), masing-masing terhubung ke ≥1 murid via `orang_tua_murid`; sebagian punya akun. Satu orang tua demo: NIK `3171000000000001`, password `OrangTua123!`.
   - Satu guru demo: username `guru.budi`, password `Guru123!`.
   - Jadwal moving class contoh untuk beberapa kelas, plus absensi pelajaran & keterlambatan 2–3 minggu terakhir (agar Laporan dan Dashboard ada isinya).
   - 1 baris `log_sinkronisasi` sukses, beberapa baris `log_aktivitas`.
   - Gunakan `@faker-js/faker` dengan locale `id_ID` dan seed tetap.
3. Script `npm run db:reset` di `backend/` (= `prisma migrate reset --force`, otomatis menjalankan seed).

**Kriteria penerimaan**
- `npm run db:reset` sukses tanpa error, bisa dijalankan berulang.
- Constraint UNIQUE berfungsi (uji: insert NIS duplikat gagal; NIK orang tua duplikat gagal; `orang_tua_murid` duplikat gagal).

### Fase 3 — Autentikasi (backend)
**Endpoint**
| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/auth/login` | body `{ identifier, password }`. `identifier` = **username** (guru & admin) atau **NIK** (orang tua). |
| POST | `/api/auth/logout` | hapus cookie |
| GET | `/api/auth/me` | profil akun yang login: `{ id, username, nama, role, isGuruPiketHariIni, harusGantiPassword }` (NIK tidak dikirim) |
| POST | `/api/auth/change-password` | `{ passwordLama, passwordBaru }` |

**Aturan**
- Cara mencari akun:
  - Jika `identifier` berisi **tepat 16 digit angka** → anggap NIK: cari `orang_tua` dengan `nik` tersebut, lalu ambil akunnya (wajib role `ORANG_TUA`).
  - Selain itu → anggap username: cari `akun` dengan `username` (case-insensitive) dan role `GURU` atau `ADMIN`.
  - Bandingkan password dengan `bcrypt.compare`.
- Username tidak boleh berupa 16 digit angka (validasi saat membuat akun guru/admin) supaya tidak bentrok dengan format NIK.
- Akun `status = NONAKTIF` → tolak (`403`, "Akun Anda dinonaktifkan. Hubungi admin sekolah.").
- Kredensial salah → `401` dengan pesan generik "Username/NIK atau password salah." (jangan bocorkan mana yang salah).
- Rate limit login: maks 5 percobaan gagal / 15 menit per IP+identifier (`express-rate-limit`).
- Sukses: set cookie `token` (httpOnly), update `terakhir_login`, catat `log_aktivitas` jenis `LOGIN`.
- Payload JWT: `{ sub: id_akun, role }`. `nama` diambil dari tabel profil (`admin`/`guru`/`orang_tua`).
- `isGuruPiketHariIni`: true jika role `GURU` dan ada `jadwal_piket` untuk hari ini (zona waktu **Asia/Jakarta**).
- Middleware `requireAuth` dan `requireRole('ADMIN')` (folder `middleware/`) dipasang di semua route `/api/admin/*`.

**Kriteria penerimaan (test Vitest + Supertest)**
- Login guru/admin pakai username → 200 + cookie ter-set. Login orang tua pakai NIK → 200.
- Orang tua mencoba login pakai username apa pun → 401. Guru mencoba login pakai NIK → 401.
- Password salah → 401. Akun nonaktif → 403. Percobaan ke-6 → 429.
- `/api/auth/me` tanpa cookie → 401.
- Akun role `GURU` mengakses `/api/admin/dashboard` → 403.
- Password di DB tidak pernah plaintext; response tidak pernah memuat `password_hash`.

### Fase 4 — Halaman Login (frontend)
**Desain:** layar terbagi dua. Kiri ±50%: foto upacara bendera full-height dengan gradasi memudar ke putih di sisi kanan. Kanan: logo bulat + teks "Al-Izhar" di pojok kiri atas; blok form di tengah vertikal: judul **"Login"** (bold besar), sub-judul **"Hi, Welcome Back!"**, label **Username**, input (lihat Tugas 1 untuk perubahan label); label **Password**, input; tombol hijau penuh lebar **"Login"** dengan sudut membulat.

**Tugas**
1. `pages/publik/Login.tsx` dengan `useState` untuk dua input; tampilkan pesan jika kosong. Label input pertama diubah dari desain menjadi **"Username / NIK"** dengan placeholder "Username (guru/admin) atau NIK (orang tua)". Satu input untuk semua role, backend yang membedakan.
2. Tambahan yang tidak ada di desain tapi wajib secara UX (gaya mengikuti desain): ikon mata tampil/sembunyi password, state loading pada tombol, pesan error di atas form (kotak merah muda) dari respons API, `autocomplete="username"` / `"current-password"`, submit dengan Enter.
3. Setelah login, redirect berdasarkan role:
   - `ADMIN` → `/admin`
   - `GURU` → `/guru` (placeholder; tampilkan juga tautan ke `/piket` jika `isGuruPiketHariIni`)
   - `ORANG_TUA` → `/orang-tua` (placeholder)
4. Jika sudah login lalu membuka `/login` → redirect ke beranda role.
5. Responsif: di layar < 1024px foto disembunyikan, form tampil penuh di tengah.
6. Jika `harusGantiPassword = true` → arahkan ke modal/halaman Ganti Password sebelum masuk dashboard.

**Kriteria penerimaan**
- Tampilan desktop 1440px cocok dengan frame Login (tata letak, teks, warna tombol).
- Login admin seed → masuk `/admin`; login orang tua demo pakai NIK → masuk `/orang-tua`. Login salah → pesan error tampil, input tidak terhapus.
- Tidak bisa membuka `/admin/*` tanpa login (redirect ke `/login`), role lain diarahkan ke beranda role-nya.
- Logout (tombol "Keluar") menghapus sesi dan kembali ke `/login`.

### Fase 5 — Layout Admin & Dashboard
**AdminLayout:** sidebar hijau lebar ±264px. Header: ikon bulat + "Al-Izhar" / "Panel Admin". Menu: **Dashboard, Pengelolaan Data, Data Orang Tua, Kelola Akun, Laporan** (ikon outline putih; item aktif = latar hijau lebih terang, rounded, teks bold). Di bawah: garis pemisah + **"Keluar"**. Di mobile sidebar jadi drawer dengan tombol hamburger.

**Endpoint** `GET /api/admin/dashboard` →
```json
{ "totalSiswa": 336, "totalGuru": 25, "totalOrangTua": 25,
  "sinkronisasiTerakhir": { "waktu": "...", "status": "SUKSES", "pesan": "Data berhasil diperbaharui!" },
  "aktivitasTerbaru": [{ "jenis": "PEMETAAN_ORANG_TUA", "deskripsi": "Pemetaan orang tua", "waktu": "..." }] }
```

**Halaman** (`/admin`): judul "Selamat Datang kembali, {nama}!", sub "Mari mulai aktivitas pembelajaran hari ini."; 3 `StatCard` (Total Siswa / Total Guru / Total Orang Tua, aksen hijau/ungu/merah); kartu **Status Sistem** ("Sinkronisasi Terakhir : HH:mm" + pesan; jika gagal tampil merah); kartu **Aktivitas Terbaru** (maks 5 item, ikon + deskripsi + waktu format "16 nov 2026, 03:08").

**Kriteria penerimaan**
- Angka sesuai jumlah di DB. Jika belum pernah sinkronisasi, tampil "Belum pernah sinkronisasi".
- Aktivitas terurut terbaru di atas.

### Fase 6 — Pengelolaan Data (hasil sinkronisasi)
**Halaman**
1. `/admin/data` — kartu **Daftar Kelas** berisi 3 baris: **Kelas 7 / Kelas 8 / Kelas 9**, sub-label "Daftar Kelas 7A - 7I" dst. (**perbaiki** typo desain yang menulis "9A - 9I" di semua baris — sub-label dibangun dari data, bukan hardcode). Tombol **"Sinkronisasi Data"** di kanan atas (tidak ada di desain, lihat Pertanyaan Terbuka #2).
2. `/admin/data/tingkat/:tingkat` — daftar rombel (7A…7I) dengan jumlah murid, wali kelas jika ada.
3. `/admin/data/kelas/:idKelas` — tab **Murid** (NIS, Nama, dengan pencarian) dan tab **Jadwal** (hari, jam, mapel, guru, ruang).
4. Tab/halaman sekunder untuk **Data Guru** dan **Data Guru Piket** (tabel sederhana: nama, email, punya akun?, hari piket). Bentuk tampilannya belum ada di desain → buat tabel sederhana konsisten dengan Kelola Akun.

**Endpoint**
- `GET /api/admin/kelas?tingkat=7`, `GET /api/admin/kelas/:id`, `GET /api/admin/kelas/:id/murid?search=`, `GET /api/admin/kelas/:id/jadwal`
- `GET /api/admin/guru?search=&piket=true`
- `POST /api/admin/sync` → menjalankan sinkronisasi, mengembalikan ringkasan; `GET /api/admin/sync/logs`

**Sinkronisasi** (logika di `modules/admin/sinkronisasi.service.ts`, query di `sinkronisasi.repository.ts`): untuk tahap ini sumber datanya file `prisma/data-sinkronisasi.json` (data dummy yang meniru data dari website sekolah). Nanti kalau API website sekolah sudah jelas, cukup ganti fungsi `ambilDataSumber()` saja.
Proses: buat baris `log_sinkronisasi` status `BERJALAN` → cek data wajib ada (NIS, nama, kelas) → simpan dengan `upsert` (berdasarkan NIS / `kode_sumber`) di dalam `prisma.$transaction` → isi jumlah ditambah/diperbarui → status `SUKSES`/`GAGAL` + pesan. Murid yang tidak lagi ada di sumber **tidak dihapus**, tapi `aktif = false`. Catat `log_aktivitas` jenis `SINKRONISASI`.

**Kriteria penerimaan**
- Menjalankan sync dua kali tidak menimbulkan duplikat.
- Sync gagal (data invalid) → transaksi di-rollback, log berstatus `GAGAL` dengan pesan, Dashboard menampilkan status gagal.
- Navigasi Kelas 7 → 7A → daftar murid berjalan; sub-label sesuai tingkat.

### Fase 7 — Data Orang Tua & Pemetaan Orang Tua–Murid
> Desain halaman ini **belum ada**. Bangun mengikuti pola tabel Kelola Akun (kartu putih, search bar abu, tombol hijau "+ Tambah", tabel, paginasi).

**Halaman**
1. `/admin/orang-tua` — tabel: Nama, NIK (tampil tersamar, mis. `3171********0001`), Email, No. HP, Anak (chip "Ahmad Fauzan • 7A", bisa lebih dari satu), Status Akun (Belum ada / Aktif / Nonaktif), Aksi (lihat, ubah, hapus). Search nama/NIK/NIS anak, filter tingkat/kelas, paginasi 10/hal.
2. Modal **Tambah/Ubah Orang Tua**: **NIK (wajib, 16 digit)**, nama, email (opsional), no. HP, hubungan (Ayah/Ibu/Wali), pilih anak (autocomplete cari nama/NIS, multi), centang "Buatkan akun login sekarang".
3. `/admin/orang-tua/:id` — detail + daftar anak terhubung; tombol "Hubungkan Murid" dan "Lepas".

**Endpoint**
- `GET/POST /api/admin/orang-tua`, `GET/PATCH/DELETE /api/admin/orang-tua/:id`
- `POST /api/admin/orang-tua/:id/murid` `{ idMurid, hubungan }`, `DELETE /api/admin/orang-tua/:id/murid/:idMurid`
- `GET /api/admin/murid/search?q=` (untuk autocomplete)

**Aturan**
- NIK orang tua wajib, 16 digit angka, unik. Email opsional tapi unik jika diisi. Pasangan (orang_tua, murid) unik.
- NIK adalah data pribadi: jangan tampilkan utuh di tabel/daftar (tersamar), jangan masukkan ke log atau respons `/api/auth/me`.
- Orang tua yang **punya akun** wajib terhubung ke ≥1 murid (proposal). Tolak melepas murid terakhir jika akun aktif (pesan jelas).
- Hapus orang tua → hapus relasi & notifikasinya; jika punya akun, akun ikut dinonaktifkan (bukan dihapus) — atau konfirmasi dulu di UI.
- Setiap tambah/lepas pemetaan → `log_aktivitas` `PEMETAAN_ORANG_TUA`.

**Kriteria penerimaan**
- Satu orang tua bisa dihubungkan ke 2 anak di kelas berbeda.
- Menghubungkan murid yang sama dua kali → error validasi "Murid sudah terhubung".
- Pencarian berdasarkan NIS anak menemukan orang tuanya.

### Fase 8 — Kelola Akun
**Desain** (`/admin/akun`): judul "Kelola Akun Pengguna"; kartu putih berisi search "Cari nama, email…" (cari juga berdasarkan username/NIK), dropdown "Semua Role" (Semua / Guru / Orang Tua / Admin), tombol hijau "+ Tambah Akun Baru"; tabel kolom **Nama Lengkap, Email/Username, Role (badge), Status (badge), Aksi** (ikon kunci = reset password, pensil = ubah, tempat sampah = hapus); footer "Menampilkan 1–3 dari 49 pengguna" + paginasi Sebelumnya/1/2/3/Berikutnya.

**Endpoint**
- `GET /api/admin/akun?search=&role=&status=&page=&limit=` → `{ data, total, page, limit }`
- `POST /api/admin/akun` — buat akun. Body: `role`, `username` (wajib untuk GURU/ADMIN, **tidak dipakai** untuk ORANG_TUA), `password?` (jika kosong → generate), dan tautan profil:
  - `ADMIN` → buat baris `admin` baru (nama wajib),
  - `GURU` → pilih `id_guru` yang **belum** punya akun (dari hasil sinkronisasi),
  - `ORANG_TUA` → pilih `id_orang_tua` yang belum punya akun; identitas login otomatis memakai NIK di data orang tua (`akun.username` = NULL).
- `PATCH /api/admin/akun/:id` — ubah username (guru/admin) dan status (Aktif ⇄ Nonaktif). NIK orang tua diubah lewat halaman Data Orang Tua.
- `POST /api/admin/akun/:id/reset-password` → generate password sementara (12 karakter), set `harus_ganti_password = true`, kembalikan sekali ke admin untuk disalin.
- `DELETE /api/admin/akun/:id` — hapus akun (profil guru/orang tua tetap ada, `id_akun` jadi null).

**Aturan**
- Admin tidak boleh menonaktifkan atau menghapus **akunnya sendiri**, dan tidak boleh menghapus admin terakhir yang aktif.
- Username unik (case-insensitive), 3–50 karakter, tidak boleh 16 digit angka. Password min 8 karakter.
- Kolom "Email/Username" pada desain diganti judulnya menjadi **"Username / NIK"**: guru & admin tampil username, orang tua tampil NIK tersamar.
- Badge Role: `GURU` biru, `ORANG_TUA` oranye, `ADMIN` ungu. Jika guru sedang punya jadwal piket, tampilkan badge kecil tambahan "Piket" (opsional).
- Semua aksi → `log_aktivitas` (`BUAT_AKUN`, `UBAH_AKUN`, `RESET_PASSWORD`, `HAPUS_AKUN`).
- Konfirmasi modal sebelum hapus & reset password.

**Kriteria penerimaan**
- Filter role + search bekerja bersamaan dan paginasi benar ("Menampilkan x–y dari N pengguna").
- Akun yang dinonaktifkan tidak bisa login (uji end-to-end dengan Fase 3).
- Setelah reset password, login dengan password lama gagal, password sementara berhasil dan memaksa ganti password.
- Tidak bisa membuat 2 akun untuk guru yang sama.

### Fase 9 — Laporan
**Desain** (`/admin/laporan`): judul "Laporan", sub "Laporan Kehadiran & Aktivitas"; panel filter: **Tipe Laporan** (default "Kehadiran Siswa"), **Kelas** ("Semua Kelas"), **Date Range** ("Pilih Tanggal"), **Search**, tombol **Terapkan Filter**; 3 kartu KPI: **Total Kehadiran** (persen + "Rata-rata bulan ini" + indikator tren), **Siswa Absen / Alfa** ("Hari ini"), **Terlambat** ("Bulan ini"); tabel: **Tanggal, Kelas, Hadir, Izin, Sakit, Alfa, Persentase** + paginasi "Menampilkan 1–5 dari 48 Laporan".

**Tipe laporan (dropdown)**: `Kehadiran Siswa` (default, per tanggal × kelas), `Keterlambatan` (per tanggal: nama, kelas, jam datang, pembinaan, guru piket), `Aktivitas Sistem` (log_aktivitas).

**Endpoint**
- `GET /api/admin/laporan/ringkasan?dari=&sampai=&idKelas=` → KPI
- `GET /api/admin/laporan/kehadiran?dari=&sampai=&idKelas=&search=&page=&limit=`
- `GET /api/admin/laporan/keterlambatan?...`
- `GET /api/admin/laporan/kehadiran/export?format=csv|xlsx` (proposal: admin bisa "mengunduh laporan")

**Aturan perhitungan (keputusan default, lihat Pertanyaan Terbuka #4)**
- Status harian murid per tanggal diturunkan dari `absensi_pelajaran` hari itu dengan prioritas: ada **Alfa** di sesi mana pun → Alfa; else ada Sakit → Sakit; else ada Izin → Izin; else Hadir. Murid tanpa satu pun record pada hari itu tidak dihitung.
- Persentase = Hadir / (Hadir + Izin + Sakit + Alfa) × 100, satu desimal.
- "Terlambat bulan ini" = jumlah baris `absensi_harian` di bulan berjalan.
- Implementasikan agregasi dengan SQL (`prisma.$queryRaw`) atau view `v_rekap_harian_kelas`, bukan loop di JS.

**Kriteria penerimaan**
- Angka tabel cocok dengan data seed (buat test dengan data kecil yang hasilnya dihitung manual).
- Filter kelas & rentang tanggal mengubah KPI dan tabel. Export CSV berisi baris yang sama dengan filter aktif.

### Fase 10 — Penyempurnaan
1. Empty state, loading skeleton, toast sukses/gagal untuk semua aksi.
2. Aksesibilitas dasar: label input terhubung, fokus terlihat, kontras badge cukup.
3. Responsif admin minimal di 768px (tablet).
4. README + `docs/` (arsitektur, api, instalasi, pengujian): cara setup, akun demo, struktur folder, daftar endpoint, cara menambah sumber sinkronisasi.
5. Test: endpoint auth dan kelola akun punya test otomatis; sisanya dicek manual pakai kriteria penerimaan di atas.

---

## 4. Ringkasan rute frontend

| Rute | Akses | Halaman |
|---|---|---|
| `/login` | publik | Login |
| `/admin` | ADMIN | Dashboard |
| `/admin/data`, `/admin/data/tingkat/:t`, `/admin/data/kelas/:id` | ADMIN | Pengelolaan Data |
| `/admin/orang-tua`, `/admin/orang-tua/:id` | ADMIN | Data Orang Tua |
| `/admin/akun` | ADMIN | Kelola Akun |
| `/admin/laporan` | ADMIN | Laporan |
| `/guru`, `/piket`, `/orang-tua` | role terkait | placeholder (tahap berikutnya) |

---

## 5. Keputusan default (dipakai sampai desain/tim memutuskan lain)

1. Role akun hanya 3: `ADMIN`, `GURU`, `ORANG_TUA` (sesuai badge di Kelola Akun). Guru Piket **bukan** role terpisah; ditentukan dari `jadwal_piket` per hari.
2. Guru & admin login pakai **username**, orang tua login pakai **NIK**. Satu input di halaman Login berlabel "Username / NIK".
3. Zona waktu semua logika tanggal: `Asia/Jakarta`.
4. Hapus data master hasil sinkronisasi tidak dilakukan; yang ada hanya penandaan `aktif = false`.
5. Halaman tanpa desain (Data Orang Tua, Data Guru, modal tambah/ubah) mengikuti pola visual Kelola Akun.

## 6. Pertanyaan terbuka (perlu jawaban tim/desainer)

1. **Halaman "Data Orang Tua"** belum ada desainnya (di proposal masih kosong). Kolom apa saja yang ditampilkan, dan apakah pemetaan dilakukan di halaman ini atau di halaman terpisah?
2. **Tombol/alur sinkronisasi** tidak terlihat di desain. Di mana admin memicu sinkronisasi (Dashboard "Status Sistem" atau Pengelolaan Data)? Otomatis terjadwal (mis. tiap 07:00) atau manual?
3. **Sumber sinkronisasi "website sekolah"**: apakah ada API (format, autentikasi), ekspor CSV/Excel, atau akses database? Saat ini dibuat adapter mock + CSV.
4. **Definisi kehadiran harian untuk Laporan**: absensi dicatat per jam pelajaran, sementara tabel laporan per tanggal × kelas (Hadir/Izin/Sakit/Alfa). Aturan prioritas di Fase 9 perlu dikonfirmasi; alternatifnya laporan dihitung per sesi.
5. **Waktu masuk murid yang tidak terlambat**: Dashboard Orang Tua menampilkan "Hadir • 06.45" dan kolom "Waktu Masuk" setiap hari, dan Dashboard Piket menampilkan "Siswa Hadir 328 / Belum Terpantau 3". Padahal di proposal Guru Piket **hanya** mencatat murid terlambat. Dari mana jam 06.45 itu berasal? (Mempengaruhi skema; lihat REVISI_ERD.)
6. **Menu "Pengajuan Izin"** muncul di desain Orang Tua tetapi tidak ada di proposal/use case. Masuk cakupan atau tidak? (Tabel sudah disiapkan sebagai opsional.)
7. **Detail Kelas 7/8/9**: desain berhenti di daftar tingkat. Tampilan daftar rombel dan daftar murid belum ada.
8. **Form "Tambah Akun Baru"**, modal ubah, konfirmasi hapus/reset belum ada desainnya.
9. **Tahun ajaran / semester**: apakah kelas & jadwal perlu dipisah per tahun ajaran? (Saat ini tidak; bisa ditambah tabel `tahun_ajaran` nanti.)
10. **Warna pasti** hijau utama: proposal `#1E6B3A` vs tampilan desain lebih terang. Mohon hex final dari Figma.
