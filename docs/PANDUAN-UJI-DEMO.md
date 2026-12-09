# Panduan Uji Coba (Server Demo)

Untuk sesi uji coba/kuesioner di server demo (Vercel + Render + Neon, lihat `DEPLOY.md`).
Semua data **sintetis** — jangan memasukkan data murid/orang tua asli.

## Mode demo

Server demo berjalan dengan `MODE_DEMO=true` (sudah diatur di `render.yaml`). Bedanya dengan aturan asli:

| Aturan asli | Mode demo |
|---|---|
| Guru piket mencatat keterlambatan hanya di hari piketnya, setelah 07:00 | Boleh kapan saja |
| Absensi pelajaran baru bisa dibuka 10 menit sebelum sesi | Sesi hari ini boleh diisi kapan saja |
| Absensi tanggal yang sudah lewat terkunci (hanya dilihat) | Bisa dibuka & diubah; tanggal mendatang tetap belum bisa |
| Sabtu & Minggu tidak ada jadwal | Sabtu & Minggu memakai jadwal hari **Jumat** |
| Pengguna bisa ganti password | Ganti password dimatikan (akun dipakai bersama) |
| Admin bisa mengubah semua akun | Tiga akun penguji tidak bisa di-reset password, dinonaktifkan, diganti username/NIK, atau dihapus |

Semua halaman menampilkan pita kuning **"Mode Demo"**. Di laptop (tanpa `MODE_DEMO`) aturan asli tetap berlaku.

## Akun untuk penguji

| Peran | Login | Password |
|---|---|---|
| Admin | `demo.admin` | isi `SEED_PASSWORD_DEMO` |
| Guru (mengajar 4 sesi setiap hari, wali kelas, guru piket Senin–Jumat) | `demo.piket` | isi `SEED_PASSWORD_DEMO` |
| Orang tua (2 anak di kelas perwalian `demo.piket`) | `3171000000000999` | isi `SEED_PASSWORD_DEMO` |

Akun dipakai bersama, jadi penguji saling melihat dan mengubah data. Contoh: murid yang sudah dicatat
terlambat oleh penguji lain akan ditolak ("sudah tercatat terlambat hari ini"); pengajuan izin yang sudah
disetujui penguji lain tidak bisa diverifikasi lagi. Sampaikan ini di petunjuk kuesioner.

Ketiga akun penguji dilindungi agar penguji tidak saling mengunci: menu Kelola Akun dan Data Orang Tua
menolak reset password, nonaktifkan, ganti username/NIK, dan hapus untuk akun-akun ini ("Akun penguji
tidak bisa diubah di server demo."). Fitur tersebut tetap bisa dicoba pada akun lain, misalnya akun guru
lain, orang tua contoh, atau akun baru yang dibuat penguji sendiri.

Alur yang bisa dicoba berpasangan: orang tua mengajukan izin → guru `demo.piket` (wali kelas) memverifikasi →
orang tua melihat notifikasi; guru piket mencatat murid terlambat → orang tua melihat log gerbang.

## Seed ulang sebelum setiap sesi uji (manual)

Seed ulang **mengosongkan seluruh database demo** lalu mengisinya kembali dengan data contoh 3 minggu terakhir.
Isian penguji sebelumnya ikut terhapus. Jawaban kuesioner (Google Form dsb.) tidak terpengaruh.

### Sekali saja: buat file `backend\.env.demo`

File ini berisi rahasia dan sudah diabaikan git — **jangan di-commit / dibagikan**.

```
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
SEED_PASSWORD_AKUN=password-rahasia-untuk-admin-guru-orang-tua
SEED_PASSWORD_DEMO=password-yang-dibagikan-ke-penguji
```

- `DATABASE_URL`: connection string Neon (Neon → Dashboard → Connect).
- `SEED_PASSWORD_AKUN`: password `admin`, `guru.budi`, dan akun biasa lainnya. Wajib diisi karena password
  bawaan tertulis di repo. Jangan dibagikan ke penguji.
- `SEED_PASSWORD_DEMO`: password ketiga akun penguji di atas (`demo.admin`, `demo.piket`, orang tua `3171000000000999`).
  Hanya password ini yang dibagikan ke penguji.

### Setiap sebelum sesi uji (Command Prompt)

```
cd /d D:\Projects\absensi-alizhar\backend
npm run seed:demo
```

Pastikan baris pertama keluaran menyebut host Neon (`Seed dimulai di ep-xxxx…neon.tech`), bukan `localhost`.
Selesai bila muncul `Seed selesai:`. Setelah itu buka alamat Vercel dan coba login dengan akun penguji.

Catatan: lampiran izin yang diunggah penguji tersimpan di disk Render free yang tidak permanen, jadi bisa
hilang saat Render restart/redeploy. Data pengajuannya tetap ada, hanya file lampirannya yang tidak bisa dibuka.
