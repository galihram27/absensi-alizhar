# Pengujian

## 1. Test otomatis (backend)

Jalankan dari folder `backend` (Command Prompt):

```
cd /d D:\Projects\absensi-alizhar\backend
npm test
npm run test:db
npx tsc --noEmit
```

| Perintah | Isi | Butuh database |
|---|---|---|
| `npm test` | Test unit & API tanpa database: status kehadiran, waktu, NIK, sinkronisasi, header keamanan, dll. (`tests/*.test.ts`) | Tidak |
| `npm run test:db` | Test terhadap database berisi data seed: login & hak akses, admin, laporan, absensi guru, guru piket, orang tua, pengajuan izin, mode demo (`tests/db/`) | Ya — jalankan `npm run seed` dulu |

Catatan:
- `test:db` memakai database dari `backend\.env` dan mengubah sebagian datanya. Jalankan `npm run seed` lagi bila
  ingin data contoh kembali bersih.
- Test logika yang bergantung jam menerima parameter `sekarang`, sehingga bisa diuji untuk jam/hari tertentu.
- Test selalu menguji aturan asli; `MODE_DEMO` di `.env` diabaikan (mode demo diuji di `tests/db/mode-demo.test.ts`).

Frontend: `cd /d D:\Projects\absensi-alizhar\frontend` lalu `npm run build` (termasuk pemeriksaan TypeScript).

## 2. Checklist uji penerimaan bersama sekolah

Dilakukan di server uji (data contoh) atau server produksi sebelum dipakai. Beri tanda ✔ bila sesuai,
catat temuan di kolom terakhir. Uji tampilan di laptop (≥ 1280px) dan HP (± 390px).

### Login & akun

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 1 | Login admin, guru (username), orang tua (NIK) | Masuk ke portal masing-masing | |
| 2 | Login dengan password salah | Pesan "Username/NIK atau password salah.", isian tidak terhapus | |
| 3 | Login akun nonaktif | Ditolak dengan pesan akun nonaktif | |
| 4 | Salah password berkali-kali (> 10×) | Diminta menunggu (dibatasi) | |
| 5 | Buka alamat portal peran lain (mis. orang tua membuka `/admin`) | Diarahkan ke beranda perannya | |
| 6 | Admin reset password seorang guru, guru login dengan password sementara | Wajib ganti password sebelum memakai aplikasi | |
| 7 | Keluar Portal, lalu buka lagi alamat portal (mis. `/guru`) | Diarahkan ke halaman login | |

### Admin

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 8 | Dashboard | Persentase kehadiran per jenjang hari ini & aktivitas terbaru tampil | |
| 9 | Pengelolaan Data → Sinkronisasi Data, dua kali | Kali kedua: 0 murid baru, tidak ada data ganda | |
| 10 | Data Orang Tua: tambah orang tua, hubungkan 2 anak beda kelas | Password sementara tampil sekali; anak terhubung; NIK tampil tersamar | |
| 11 | Kelola Akun: buat akun guru, nonaktifkan, coba login | Akun nonaktif tidak bisa login | |
| 12 | Laporan kehadiran/keterlambatan/izin/aktivitas + ekspor Excel & PDF | Angka sama dengan tampilan; file sesuai filter | |

### Guru ampu & wali kelas

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 13 | Dashboard & Jadwal Mengajar | Sesi sesuai jadwal; status Menunggu/Belum Diabsen/Presensi Selesai sesuai jam | |
| 14 | Buka absensi > 10 menit sebelum sesi | Ditolak dengan jam buka | |
| 15 | Isi absensi (ada murid Alfa), simpan, buka ulang | Status tersimpan tampil; orang tua murid Alfa menerima notifikasi | |
| 16 | Buka absensi tanggal kemarin | Terkunci, hanya bisa dilihat | |
| 17 | Riwayat Absensi + ekspor | Rekap cocok dengan absensi yang diisi | |
| 18 | Wali kelas: Verifikasi Izin → setujui pengajuan | Orang tua menerima notifikasi; saat guru membuka absensi tanggal itu, murid otomatis terisi Izin/Sakit | |
| 19 | Guru bukan wali kelas membuka pengajuan murid kelas lain | Tidak bisa melihat/memverifikasi | |

### Guru piket

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 20 | Catat keterlambatan di luar hari piket / sebelum 07:00 | Ditolak dengan pesan jelas | |
| 21 | Cari murid → Simpan & Mulai Timer | Masuk antrean dengan timer 20 menit; orang tua menerima notifikasi | |
| 22 | Catat murid yang sama dua kali di hari yang sama | Ditolak "sudah tercatat" | |
| 23 | Tekan Selesai / tunggu 20 menit | Status Pembinaan Selesai (disubmit piket / otomatis) | |
| 24 | Murid ke-3× / ke-4× terlambat dalam sebulan | Tampil arahan BK / panggilan orang tua | |

### Orang tua (cek juga di HP)

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 25 | Orang tua dengan 2 anak: ganti anak | Data berganti sesuai anak | |
| 26 | Kehadiran & Presensi hari ini | Status per jam (Menunggu/Hadir/Hadir Terlambat/Izin/Sakit/Alfa) & log gerbang benar | |
| 27 | Riwayat Presensi bulan ini | Ringkasan & rincian harian cocok | |
| 28 | Ajukan izin sakit 3 hari tanpa lampiran | Ditolak: sakit > 2 hari wajib lampiran | |
| 29 | Ajukan izin dengan lampiran > 5 MB atau file bukan JPG/PNG/PDF | Ditolak | |
| 30 | Ajukan izin dengan lampiran yang benar | Muncul di daftar orang tua & wali kelas; lampiran bisa dibuka keduanya | |
| 31 | Lonceng notifikasi | Jumlah belum dibaca benar; klik menandai dibaca | |

### Produksi (khusus server sekolah)

| # | Langkah | Hasil yang diharapkan | ✔ / Temuan |
|---|---|---|---|
| 32 | Buka alamat aplikasi | Memakai `https://`, gembok tampil di browser | |
| 33 | Admin pertama login | Wajib ganti password | |
| 34 | Keesokan harinya: `logs backup` | Ada file `db-…dump` & `lampiran-…tar.gz` hari itu | |
| 35 | Uji restore di server uji (bukan produksi) dari backup produksi | Data kembali sesuai waktu backup ([BACKUP-RESTORE.md](BACKUP-RESTORE.md)) | |
