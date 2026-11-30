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

## 4. Isi data dummy (seed) — sekali saja, dari laptop

Jalankan di PowerShell dari folder `backend/`:

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
npx prisma migrate deploy   # aman diulang; memastikan tabel sudah ada
npx tsx prisma/seed.ts      # isi data sintetis + akun demo
Remove-Item Env:DATABASE_URL  # kembalikan ke database lokal
```

Lalu buka alamat Vercel dan login dengan akun demo.

## 5. Setelah online — wajib

- **Ganti password akun demo** (`admin`, `guru.budi`, orang tua `3171000000000001`) lewat menu Ganti Password.
  Password bawaannya tertulis di `CLAUDE.md` yang ada di GitHub, jadi siapa pun yang membaca repo bisa login.
  Alternatif: jadikan repo GitHub **private**.
- Bagikan alamat Vercel hanya ke tim.

## Pembaruan berikutnya

Setiap `git push` ke `main`:
- Vercel otomatis build ulang frontend.
- Render otomatis build ulang backend dan menjalankan migrasi baru (`prisma migrate deploy`).
- Data di Neon **tidak** di-reset. Untuk mengulang data dari awal, jalankan langkah 4 lagi
  setelah mengosongkan database di Neon (Neon → Branches → Reset/buat branch baru).

## Batasan paket gratis

| Hal | Dampak |
|---|---|
| Render free "tidur" setelah ±15 menit tanpa akses | Akses pertama lambat (±30–60 detik) atau gagal sekali; muat ulang halaman. Bisa "dibangunkan" dulu lewat `/api/health`. |
| Disk Render free tidak permanen | File di `backend/uploads/` hilang setiap redeploy/restart. Berpengaruh pada **lampiran izin (Fase 14)** — perlu disk berbayar Render atau penyimpanan lain; diputuskan saat Fase 14. |
| Neon free: kuota komputasi & 0,5 GB | Lebih dari cukup untuk data dummy satu sekolah. |
| `TRUST_PROXY=2` | Perkiraan jumlah proxy (Vercel + Render) agar rate limit login membaca IP asli. Bila meleset, dampaknya kecil karena kunci rate limit juga memakai username/NIK. |
