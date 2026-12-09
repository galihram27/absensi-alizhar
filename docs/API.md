# Daftar Endpoint API

Semua endpoint berawalan `/api`. Body dan response berupa JSON (kecuali ekspor file & lampiran). Autentikasi
memakai cookie httpOnly `token` yang diset oleh `POST /api/auth/login`.

Error selalu berbentuk `{ "message": "..." }` dengan status: `400` input tidak valid · `401` belum login /
login salah · `403` tidak berhak · `404` tidak ditemukan · `409` bentrok data (mis. sudah tercatat) ·
`413` data terlalu besar · `422` data sinkronisasi tidak valid · `429` terlalu banyak percobaan login.

Kode sumber rute: `backend/src/modules/**/*.routes.ts`. Skema validasi body/query: `*.schema.ts` di folder yang sama.

## Umum & autentikasi

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/health` | publik | Cek server hidup |
| GET | `/publik/ringkasan` | publik | Ringkasan untuk halaman login |
| POST | `/auth/login` | publik | Login dengan `identifier` (username atau NIK 16 digit) + `password`; rate limited |
| POST | `/auth/logout` | publik | Hapus cookie |
| GET | `/auth/me` | login | Profil pengguna (tanpa NIK & hash password) |
| POST | `/auth/change-password` | login | Ganti password (`passwordLama`, `passwordBaru`); ditolak di mode demo |
| GET | `/tahun-ajaran/aktif` | login | Tahun ajaran & semester aktif |
| GET | `/waktu` | login | Jam server (untuk timer pembinaan) |
| GET | `/notifikasi` | login | Daftar notifikasi + jumlah belum dibaca |
| PATCH | `/notifikasi/baca-semua` | login | Tandai semua dibaca |
| PATCH | `/notifikasi/:id/baca` | login | Tandai satu notifikasi dibaca |
| GET | `/izin/:id/lampiran` | admin, wali kelas murid, orang tua murid | Unduh lampiran pengajuan izin |

## Admin — `/admin/*` (role `ADMIN`)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/admin/dashboard` | Kehadiran per jenjang hari ini, aktivitas terbaru, sinkronisasi terakhir |
| GET | `/admin/kelas` | Daftar kelas per tingkat |
| GET | `/admin/murid/search` | Cari/daftar murid (filter kelas, kata kunci, paginasi) |
| GET | `/admin/murid/:id` | Detail murid + orang tua terhubung |
| GET | `/admin/guru` | Daftar guru |
| POST | `/admin/sync` | Jalankan sinkronisasi data sekolah |
| GET | `/admin/sync/logs` | Riwayat sinkronisasi |
| GET · POST | `/admin/orang-tua` | Daftar (cari, filter, paginasi) · tambah orang tua (+ akun, password sementara) |
| GET · PATCH · DELETE | `/admin/orang-tua/:id` | Detail · ubah · hapus orang tua |
| POST | `/admin/orang-tua/:id/murid` | Hubungkan anak |
| DELETE | `/admin/orang-tua/:id/murid/:idMurid` | Lepas hubungan anak |
| GET · POST | `/admin/akun` | Daftar akun (filter role/status, cari, paginasi) · buat akun admin, guru, atau orang tua (password sementara) |
| GET | `/admin/akun/kandidat` | Guru / orang tua yang belum punya akun |
| GET · PATCH · DELETE | `/admin/akun/:id` | Detail · ubah (status, username) · hapus akun |
| POST | `/admin/akun/:id/reset-password` | Reset password (wajib ganti saat login berikutnya) |
| GET | `/admin/izin` | Semua pengajuan izin (`bisaDiverifikasi` = kelasnya tanpa wali kelas aktif) |
| PATCH | `/admin/izin/:id` | Setujui/tolak pengajuan kelas tanpa wali kelas aktif |

### Laporan — `/admin/laporan/*`

Setiap laporan punya daftar (`GET /`) dan ekspor (`GET /export?format=xlsx|pdf`) dengan filter yang sama.

| Endpoint | Isi |
|---|---|
| `/admin/laporan/kehadiran` | Rekap kehadiran per murid/kelas dalam rentang tanggal |
| `/admin/laporan/keterlambatan` | Rekap keterlambatan & tindak lanjut |
| `/admin/laporan/izin` | Rekap pengajuan izin |
| `/admin/laporan/aktivitas` | Log aktivitas sistem |

## Guru ampu — `/guru/*` (role `GURU`)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/guru/dashboard` | Sesi hari ini, ringkasan, absensi belum diisi |
| GET | `/guru/jadwal` | Jadwal mengajar pekan berjalan + status tiap sesi |
| GET | `/guru/absensi/:idJadwal?tanggal=` | Daftar murid + status tersimpan/prefill izin, status akses (terbuka/terkunci) |
| PUT | `/guru/absensi/:idJadwal` | Simpan absensi sesi (semua murid wajib berstatus) |
| GET | `/guru/riwayat` | Riwayat absensi tersimpan (filter, paginasi) |
| GET | `/guru/riwayat/export` | Ekspor riwayat |
| GET | `/guru/riwayat/:idJadwal/:tanggal` | Rincian satu sesi |
| GET | `/guru/izin` | Pengajuan izin murid perwalian (khusus wali kelas) |
| PATCH | `/guru/izin/:id` | Setujui/tolak (khusus wali kelas murid itu) |

## Guru piket — `/piket/*` (role `GURU` + punya jadwal piket)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/piket/dashboard` | Ringkasan keterlambatan & pembinaan hari ini |
| GET | `/piket/murid/cari?q=` | Cari murid aktif + akumulasi keterlambatan bulan ini |
| GET | `/piket/keterlambatan/hari-ini` | Antrean pencatatan & pembinaan hari ini |
| POST | `/piket/keterlambatan` | Catat murid terlambat (memulai pembinaan 20 menit, notifikasi orang tua) |
| PATCH | `/piket/keterlambatan/:id/selesai` | Selesaikan pembinaan lebih awal |
| GET | `/piket/riwayat` | Riwayat keterlambatan & pembinaan (filter bulan, paginasi) |
| GET | `/piket/riwayat/export` | Ekspor riwayat |

## Orang tua — `/orang-tua/*` (role `ORANG_TUA`)

Setiap endpoint dengan `:idMurid` memeriksa bahwa murid itu anak dari orang tua yang login (403 bila bukan).

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/orang-tua/anak` | Daftar anak yang terhubung |
| GET | `/orang-tua/anak/:idMurid/dashboard` | Ringkasan kehadiran anak |
| GET | `/orang-tua/anak/:idMurid/kehadiran?tanggal=` | Status per jam pelajaran pada tanggal itu + log gerbang |
| GET | `/orang-tua/anak/:idMurid/riwayat` | Riwayat presensi harian (filter bulan) |
| GET | `/orang-tua/anak/:idMurid/riwayat/:tanggal` | Rincian per jam satu hari |
| GET | `/orang-tua/aktivitas` | Aktivitas/notifikasi terbaru semua anak |
| GET | `/orang-tua/izin` | Daftar pengajuan izin |
| POST | `/orang-tua/izin` | Ajukan izin (`multipart/form-data`, lampiran opsional maks. 5 MB: JPG/PNG/PDF) |
