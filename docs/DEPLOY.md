# Deploy Demo: Vercel + Render + Neon

Susunan:

```
Browser ──► Vercel (frontend React, folder frontend/)
              │  /api/*  diteruskan (rewrite di frontend/vercel.json)
              ▼
            Render (backend Express, folder backend/, render.yaml)
              ▼
            Neon (PostgreSQL online)
```

Karena `/api` diteruskan oleh Vercel, browser melihat frontend dan API di **satu alamat**.
Cookie login (`httpOnly`, `sameSite: lax`) dan CORS bekerja tanpa perubahan kode.

> ⚠️ Hanya untuk **data dummy** (seed). Jangan pernah memasukkan data murid/orang tua asli.

---

## 1. Neon — database

1. Daftar di <https://neon.tech> → **Create project**.
   - Postgres version: **15** (sama dengan lokal).
   - Region: **AWS Asia Pacific (Singapore)** — dekat dengan Render Singapore.
2. Buka **Connect** → matikan **Connection pooling** → salin connection string, bentuknya:
   ```
   postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   Pakai koneksi **langsung (non-pooled)**: backend di Render berupa satu server yang selalu hidup,
   jadi tidak butuh pooler, dan `prisma migrate` memang harus lewat koneksi langsung.
3. Simpan string ini — dipakai di langkah 2 dan 4. **Jangan** di-commit ke Git.

## 2. Render — backend

1. Daftar di <https://render.com> dengan akun GitHub.
2. **New → Blueprint** → pilih repo `absensi-alizhar`. Render membaca `render.yaml` di akar repo.
3. Isi variabel yang diminta:
   - `DATABASE_URL` = connection string Neon dari langkah 1.
   - `FRONTEND_URL` = isi sementara `https://absensi-alizhar.vercel.app` (diperbaiki di langkah 3 bila alamat Vercel berbeda).
   - `JWT_SECRET` dibuat acak otomatis oleh Render.
4. **Apply**. Render akan: `npm ci` → `prisma generate` → `prisma migrate deploy` (membuat tabel di Neon) → menjalankan server.
5. Setelah status **Live**, buka `https://<nama-service>.onrender.com/api/health` → harus muncul `{"status":"ok"}`.
6. Catat alamat backend-nya. Bila bukan `https://absensi-alizhar-api.onrender.com`
   (nama sudah dipakai orang lain), ubah `destination` di `frontend/vercel.json`, commit, lalu push.

## 3. Vercel — frontend

1. Daftar di <https://vercel.com> dengan akun GitHub → **Add New → Project** → pilih repo `absensi-alizhar`.
2. Pengaturan:
   - **Root Directory**: `frontend`
   - Framework Preset: **Vite** (terdeteksi otomatis); Build Command `npm run build`; Output `dist`.
   - Tidak perlu environment variable.
3. **Deploy**. Catat alamatnya (mis. `https://absensi-alizhar.vercel.app`).
4. Bila alamatnya berbeda dari yang diisi di Render: Render → service → **Environment** → ubah `FRONTEND_URL` → simpan (otomatis redeploy).

## 4. Isi data dummy (seed) — dari laptop

Buat file `backend\.env.demo` (berisi `DATABASE_URL` Neon dan password seed; isi lengkapnya di
`PANDUAN-UJI-DEMO.md`), lalu jalankan di Command Prompt:

```
cd /d D:\Projects\absensi-alizhar\backend
npm run seed:demo
```

Tabel sudah dibuat Render saat deploy (`prisma migrate deploy`). Lalu buka alamat Vercel dan login.
Seed ulang sebelum setiap sesi uji memakai perintah yang sama.

## 5. Setelah online — wajib

- **Jangan pakai password bawaan.** Password bawaan akun seed tertulis di `CLAUDE.md` di GitHub. Isi
  `SEED_PASSWORD_AKUN` dan `SEED_PASSWORD_DEMO` di `backend\.env.demo` sebelum `npm run seed:demo`
  (menu Ganti Password dimatikan saat `MODE_DEMO=true`). Alternatif tambahan: jadikan repo GitHub **private**.
- Bagikan alamat Vercel hanya ke tim.

## Pembaruan berikutnya

Setiap `git push` ke `main`:
- Vercel otomatis build ulang frontend.
- Render otomatis build ulang backend dan menjalankan migrasi baru (`prisma migrate deploy`).
- Data di Neon **tidak** di-reset. Untuk mengulang data dari awal, jalankan langkah 4 lagi
  (seed mengosongkan semua tabel sendiri).

## Batasan paket gratis

| Hal | Dampak |
|---|---|
| Render free "tidur" setelah ±15 menit tanpa akses | Akses pertama lambat (±30–60 detik) atau gagal sekali; muat ulang halaman. Bisa "dibangunkan" dulu lewat `/api/health`. |
| Disk Render free tidak permanen | File di `backend/uploads/` hilang setiap redeploy/restart. Berpengaruh pada **lampiran izin** — untuk demo diterima apa adanya; versi sekolah memakai instalasi Docker dengan volume permanen + backup harian ([INSTALASI.md](INSTALASI.md)). |
| Neon free: kuota komputasi & 0,5 GB | Lebih dari cukup untuk data dummy satu sekolah. |
| `TRUST_PROXY=2` | Perkiraan jumlah proxy (Vercel + Render) agar rate limit login membaca IP asli. Bila meleset, dampaknya kecil karena kunci rate limit juga memakai username/NIK. |
