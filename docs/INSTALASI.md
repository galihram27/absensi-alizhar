# Instalasi

Dokumen ini punya dua bagian:

1. **Pengembangan** di laptop Windows (Command Prompt) dengan data contoh.
2. **Produksi** untuk sekolah: Docker di server sekolah atau VPS, tanpa data contoh.

Server demo untuk sesi uji coba (Vercel + Render + Neon) dibahas terpisah di [DEPLOY.md](DEPLOY.md).

---

## 1. Pengembangan (laptop)

### Kebutuhan

- Node.js ≥ 22 (disarankan 24) — <https://nodejs.org>
- Docker Desktop — menjalankan PostgreSQL 15 lokal
- Git

### Langkah pertama kali

```
cd /d D:\Projects\absensi-alizhar
docker compose up -d
copy .env.example backend\.env
```

Buka `backend\.env` dan isi `JWT_SECRET` dengan teks acak panjang. Isi lain boleh dibiarkan.

```
cd /d D:\Projects\absensi-alizhar\backend
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

Backend berjalan di <http://localhost:4000> (cek: <http://localhost:4000/api/health>).

Di jendela Command Prompt kedua:

```
cd /d D:\Projects\absensi-alizhar\frontend
npm install
npm run dev
```

Buka <http://localhost:5173>. Vite meneruskan `/api` ke backend.

### Akun contoh (dari `npm run seed`)

| Peran | Login | Password |
|---|---|---|
| Admin | `admin` | `Admin123!` |
| Guru (Matematika, wali kelas 7A, piket Sen/Rab/Jum) | `guru.budi` | `Guru123!` |
| Orang tua (2 anak) | `3171000000000001` | `OrangTua123!` |
| Guru nonaktif (uji login ditolak) | `guru.nonaktif` | `Guru123!` |
| Penguji mode demo (admin) | `demo.admin` | `Demo123!` |
| Penguji mode demo (guru) | `demo.piket` | `Demo123!` |
| Penguji mode demo (orang tua) | `3171000000000999` | `Demo123!` |

### Perintah yang sering dipakai (di folder `backend`)

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan backend dan memuat ulang otomatis saat kode berubah |
| `npm run seed` | **Mengosongkan** database lokal lalu mengisi ulang data contoh 3 minggu terakhir |
| `npm run db:reset` | Menghapus & membuat ulang database dari migrasi, lalu seed |
| `npm run db:data-sinkronisasi` | Membuat ulang file dummy `prisma/data-sinkronisasi.json` |
| `npm test` / `npm run test:db` | Test otomatis (lihat [PENGUJIAN.md](PENGUJIAN.md)) |
| `npx tsc --noEmit` | Pemeriksaan tipe TypeScript |

### Mode demo di laptop (opsional)

Tambahkan baris `MODE_DEMO=true` di `backend\.env` lalu jalankan ulang backend. Aturan jam sekolah
dilonggarkan (lihat [PANDUAN-UJI-DEMO.md](PANDUAN-UJI-DEMO.md)). Hapus barisnya untuk kembali ke aturan asli.

### Menghentikan

Tekan `Ctrl+C` di kedua jendela. Database: `docker compose stop` (data tetap tersimpan).

Bila port 5173/4000 masih terpakai:

```
netstat -ano | findstr :5173
taskkill /PID <pid> /T /F
```

---

## 2. Produksi (server sekolah / VPS)

> **Pilihan hosting belum diputuskan.** Cara di bawah memakai Docker sehingga sama untuk server sekolah
> (Windows/Linux) maupun VPS/cloud mana pun yang bisa menjalankan Docker.

### Susunan

```
Pengguna ──HTTPS──► proxy HTTPS (server/hosting) ──► web (nginx: frontend + /api)
                                                        └──► backend (Express) ──► db (PostgreSQL 15)
                    backup: pg_dump + arsip lampiran setiap hari ──► folder ./backup
```

Semua diatur di `docker-compose.prod.yml`. Data database dan lampiran izin disimpan di volume Docker
(`db-data`, `lampiran`), jadi tidak hilang saat container dibuat ulang atau aplikasi diperbarui.

### Kebutuhan server

- Docker Engine + Docker Compose v2 (di Windows: Docker Desktop).
- RAM ≥ 2 GB, disk ≥ 20 GB (database + lampiran + backup 14 hari).
- **Domain dan HTTPS.** Cookie login bertanda `secure`, sehingga **login hanya berhasil lewat `https://`**
  (pengecualian: `http://localhost` di server itu sendiri, untuk percobaan).

### Langkah instalasi

1. **Ambil kode** ke server:
   ```
   git clone https://github.com/galihram27/absensi-alizhar.git
   cd absensi-alizhar
   ```
2. **Buat `.env.produksi`** dari contoh, lalu isi semua nilainya (password database, `JWT_SECRET` acak ≥ 32
   karakter, alamat aplikasi, akun admin pertama, tahun ajaran & tanggal semester):
   ```
   copy .env.produksi.example .env.produksi
   ```
   (Linux: `cp .env.produksi.example .env.produksi`). File ini berisi rahasia — jangan di-commit/dibagikan.
3. **Siapkan data sekolah** untuk Sinkronisasi: buat folder `data-sekolah` di akar proyek dan letakkan
   `data-sinkronisasi.json` dari sekolah di dalamnya (format sama dengan `backend/prisma/data-sinkronisasi.json`).
   Tanpa file ini, tombol Sinkronisasi menampilkan pesan bahwa sumber data belum diatur — data contoh
   **tidak pernah** dipakai di produksi.
4. **Bangun & jalankan**:
   ```
   docker compose -f docker-compose.prod.yml --env-file .env.produksi up -d --build
   ```
   Saat backend mulai, migrasi database dijalankan otomatis. Cek: buka `http://localhost:<PORT_WEB>/api/health`
   di server → `{"status":"ok"}`.
5. **Buat tahun ajaran aktif & akun admin pertama** (sekali saja; aman bila terulang):
   ```
   docker compose -f docker-compose.prod.yml --env-file .env.produksi exec backend npm run seed:produksi
   ```
   Perintah ini **tidak menghapus** data apa pun. Bila username admin sudah ada, akunnya tidak diubah.
6. **Pasang HTTPS** di depan port `PORT_WEB` (lihat di bawah), lalu buka alamat aplikasi.
7. **Login sebagai admin** → wajib mengganti password → buka **Pengelolaan Data** → **Sinkronisasi Data**.
   Setelah itu buat akun guru di **Kelola Akun** dan data orang tua di **Data Orang Tua**.
8. Kosongkan `ADMIN_PASSWORD` di `.env.produksi` setelah admin mengganti password.

### HTTPS

Container `web` mendengarkan HTTP di `PORT_WEB` (bawaan 80). Pilih satu cara sesuai hosting:

- **Server/VPS dengan domain sendiri:** pasang proxy HTTPS (mis. Caddy, nginx + Let's Encrypt, atau panel
  hosting) yang meneruskan ke `http://127.0.0.1:<PORT_WEB>`. Ubah `PORT_WEB` (mis. 8080) bila port 80 dipakai proxy.
- **Cloudflare Tunnel / load balancer cloud:** arahkan ke `http://<server>:<PORT_WEB>`.

Atur `TRUST_PROXY` di `.env.produksi`: `1` bila pengguna langsung ke container `web`, `2` bila ada satu proxy
HTTPS di depannya (paling umum). Nilai ini dipakai pembatas percobaan login untuk membaca IP asli.

### Memperbarui aplikasi

```
docker compose -f docker-compose.prod.yml --env-file .env.produksi exec backup sh /backup.sh sekarang
git pull
docker compose -f docker-compose.prod.yml --env-file .env.produksi up -d --build
```

Baris pertama membuat backup manual sebelum update. Migrasi database baru dijalankan otomatis saat backend mulai.

### Perintah pemeliharaan

| Keperluan | Perintah (dari akar proyek) |
|---|---|
| Status container | `docker compose -f docker-compose.prod.yml --env-file .env.produksi ps` |
| Log backend | `docker compose -f docker-compose.prod.yml --env-file .env.produksi logs -f backend` |
| Log backup | `docker compose -f docker-compose.prod.yml --env-file .env.produksi logs backup` |
| Hentikan aplikasi | `docker compose -f docker-compose.prod.yml --env-file .env.produksi stop` |
| Jalankan lagi | `docker compose -f docker-compose.prod.yml --env-file .env.produksi start` |

**Jangan** memakai `down -v`: opsi `-v` menghapus volume database dan lampiran.

### Hal yang belum diputuskan sebelum dipakai sekolah

- **Jadwal pelajaran & jadwal piket** belum termasuk data Sinkronisasi dan belum ada menu untuk mengisinya.
  Sumber data jadwal (website sekolah, file Excel, atau menu admin baru) perlu diputuskan sebelum rilis.
- Format data dari website sekolah (API, ekspor file, atau akses database).
- Hosting, domain, dan kontak pos piket resmi (`KONTAK_POS_PIKET`).
