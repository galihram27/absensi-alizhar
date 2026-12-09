# Panduan Pengguna

Panduan singkat untuk setiap peran. Semua nama di gambar adalah **data contoh**, bukan murid atau orang tua asli.

- [Masuk & keluar](#masuk--keluar)
- [Admin (Tata Usaha)](#admin-tata-usaha)
- [Guru Ampu & Wali Kelas](#guru-ampu--wali-kelas)
- [Guru Piket](#guru-piket)
- [Orang Tua](#orang-tua)
- [Pertanyaan umum](#pertanyaan-umum)

---

## Masuk & keluar

![Halaman login](gambar/01-login.jpg)

1. Buka alamat aplikasi di browser (Chrome, Edge, Safari, atau Firefox versi terbaru).
2. Isi **Username / NIK**:
   - Guru & admin: **username** (huruf besar/kecil tidak berpengaruh).
   - Orang tua: **NIK** 16 digit.
3. Isi **Kata Sandi** lalu tekan **Masuk ke Portal**.
4. Saat pertama kali masuk, atau setelah password direset tata usaha, aplikasi meminta **mengganti password**.
   Password baru minimal 8 karakter.

Untuk keluar, tekan **Keluar Portal** (di bawah menu samping) atau ikon akun di kanan atas → Keluar.
Lupa password? Hubungi Tata Usaha untuk reset — password sementara hanya berlaku sampai Anda menggantinya.

Ikon **lonceng** di kanan atas menampilkan notifikasi. Titik merah berarti ada notifikasi yang belum dibaca.

---

## Admin (Tata Usaha)

### Dashboard

![Dashboard admin](gambar/02-admin-dashboard.jpg)

- **Ringkasan Kehadiran Per Jenjang**: persentase hadir hari ini untuk kelas 7, 8, dan 9, diperbarui otomatis tiap menit.
- **Aktivitas Sistem Terbaru**: pencatatan, absensi, sinkronisasi, dan perubahan akun terakhir.
- **Akses Cepat**: Sinkronisasi Data, Kelola Akun, dan Unduh Laporan Bulanan (PDF bulan berjalan).

### Pengelolaan Data Siswa & Sinkronisasi

![Pengelolaan data siswa](gambar/03-admin-pengelolaan-data.jpg)

- Pilih **Kelas 7/8/9** lalu **rombel** (A, B, …) untuk melihat daftar murid. Ikon mata membuka detail murid
  beserta orang tua yang terhubung.
- Data murid, guru, kelas, wali kelas, mapel, dan ruang **tidak diubah manual** — semuanya berasal dari data
  sekolah. Tekan **Sinkronisasi Data** untuk memperbarui. Murid yang sudah tidak ada di data sekolah otomatis
  menjadi **Nonaktif** (datanya tidak dihapus).
- Waktu dan hasil sinkronisasi terakhir tampil di bawah tombol.

### Data Orang Tua

![Data orang tua](gambar/04-admin-data-orang-tua.jpg)

1. **Tambah Data Orang Tua**: isi nama, NIK, no. HP/WhatsApp (opsional), email (opsional), lalu pilih anak.
   Akun orang tua dibuat sekaligus — **salin password sementara** yang tampil (hanya ditampilkan sekali) dan
   berikan ke orang tua bersama NIK-nya.
2. **Edit**: ubah data orang tua, hubungkan anak lain (mis. kakak-adik beda kelas), atau lepas hubungan anak.
3. Cari dengan nama orang tua, no. HP, atau nama/NIS murid. NIK selalu tampil tersamar (`3171********0001`).

### Kelola Akun

![Kelola akun](gambar/05-admin-kelola-akun.jpg)

- **Tambah Akun Baru**: pilih peran (Guru / Orang Tua / Admin). Untuk guru, pilih nama guru dari data sekolah
  lalu tentukan username. Password sementara tampil sekali.
- **Edit**: ubah username atau status **Aktif/Nonaktif**. Akun nonaktif tidak bisa login, datanya tetap tersimpan.
- **Reset Password**: membuat password sementara baru; pengguna wajib menggantinya saat login berikutnya.
- Satu guru hanya boleh punya satu akun.

### Laporan

![Laporan](gambar/06-admin-laporan.jpg)

1. Pilih **Tipe Laporan** (rekap kehadiran, keterlambatan, pengajuan izin, atau log aktivitas), **kelas**, dan
   **rentang tanggal**.
2. Tekan **Tampilkan Laporan** untuk pratinjau.
3. **Unduh PDF** atau **Export Excel** mengunduh laporan dengan filter yang sama persis.

### Pengajuan Izin

Menampilkan semua pengajuan izin. Admin hanya **memverifikasi pengajuan dari kelas yang tidak punya wali kelas
aktif**; pengajuan lain diverifikasi wali kelasnya masing-masing.

---

## Guru Ampu & Wali Kelas

### Dashboard & Jadwal Mengajar

![Dashboard guru](gambar/07-guru-dashboard.jpg)

- **Jadwal Pelajaran Hari Ini** berisi sesi Anda dengan status:
  - **Menunggu Jam Pelajaran** — sesi belum dimulai,
  - **Belum Diabsen** — sesi sudah dimulai tetapi absensi belum disimpan,
  - **Presensi Selesai** — absensi sudah disimpan.
- Kartu **Absensi Belum Diisi** mengingatkan sesi yang terlewat.
- Menu **Jadwal Mengajar** menampilkan jadwal satu pekan.
- Guru yang juga bertugas piket melihat tautan **Portal Guru Piket** di menu samping.

### Mengisi Absensi Pelajaran

![Absensi pelajaran](gambar/08-guru-absensi.jpg)

1. Tekan **Buka Absensi** pada sesi (bisa dibuka mulai **10 menit sebelum** jam pelajaran).
2. Pilih **Hadir / Izin / Sakit / Alfa** untuk setiap murid. **Tandai Semua Hadir** mempercepat pengisian.
   Murid yang izinnya sudah disetujui wali kelas otomatis terisi Izin/Sakit.
3. Tekan **Simpan Absensi**. Pesan hijau di atas layar menampilkan rekapnya.
4. Absensi bisa diubah sampai akhir hari yang sama. Setelah tanggalnya lewat, absensi **terkunci** (hanya bisa dilihat).

Murid yang ditandai **Alfa** membuat orang tuanya menerima notifikasi.

**Riwayat Absensi** menampilkan semua absensi yang sudah disimpan dan bisa diekspor ke Excel/PDF.

### Verifikasi Izin (khusus wali kelas)

![Verifikasi izin](gambar/09-guru-verifikasi-izin.jpg)

1. Menu **Verifikasi Izin** hanya muncul untuk wali kelas, berisi pengajuan dari orang tua murid perwalian.
2. Tekan **Tinjau** untuk membaca alasan dan membuka lampiran (surat dokter, dsb.).
3. Pilih **Setujui** atau **Tolak** (catatan opsional). Orang tua langsung menerima notifikasi.
4. Bila disetujui padahal murid sudah tercatat Alfa di sesi tertentu, aplikasi menampilkan daftar sesi itu —
   hubungi guru ampu terkait untuk mengubah absensinya.

---

## Guru Piket

Portal ini tersedia untuk guru yang punya jadwal piket. Keterlambatan hanya bisa dicatat **pada hari piket Anda**,
**setelah pukul 07:00**.

### Catat Keterlambatan

![Catat keterlambatan](gambar/10-piket-catat.jpg)

1. Ketik nama atau NIS murid, lalu pilih dari daftar. Kelas terisi otomatis.
2. **Status Tindak Lanjut Akumulasi** menunjukkan berapa kali murid terlambat bulan ini:
   ≥ 3× → **arahan BK**, ≥ 4× → **panggilan orang tua**.
3. Tekan **Simpan & Mulai Timer (20m)**. Murid masuk **Antrean** dengan hitung mundur 20 menit pembinaan membaca
   buku di perpustakaan, dan orang tuanya menerima notifikasi.
4. Pembinaan selesai otomatis saat timer habis, atau tekan **Selesai** di antrean bila sudah tuntas lebih awal.

Murid yang sama hanya bisa dicatat sekali per hari.

### Riwayat & Pembinaan

![Riwayat piket](gambar/11-piket-riwayat.jpg)

Rekap keterlambatan per bulan, filter status/tindak lanjut, detail per catatan, dan ekspor Spreadsheet/PDF.

---

## Orang Tua

Tampilan dirancang untuk **HP**. Di laptop tampilannya menyesuaikan. Bila punya lebih dari satu anak, pilih anak
lewat kotak nama di bagian atas.

| Dashboard | Kehadiran & Presensi | Pengajuan Izin |
|---|---|---|
| ![Dashboard orang tua](gambar/12-ortu-dashboard.png) | ![Kehadiran](gambar/13-ortu-kehadiran.png) | ![Pengajuan izin](gambar/14-ortu-pengajuan-izin.png) |

### Dashboard

Status kehadiran hari ini, akses cepat (Ajukan Izin, Riwayat), ringkasan kehadiran bulan ini, status pengajuan izin terakhir, serta notifikasi & aktivitas terbaru.

### Kehadiran & Presensi

- **Presensi Per Jam**: status setiap jam pelajaran — **Menunggu** (guru belum mengabsen), **Hadir**,
  **Hadir Terlambat**, **Izin**, **Sakit**, atau **Tidak Hadir (Alfa)**. Diperbarui otomatis tiap 30 detik.
- **Log gerbang**: jam tiba bila anak tercatat terlambat oleh guru piket.
- Pilih tanggal lain lewat kotak tanggal.

### Riwayat Presensi

Rekap per bulan dan rincian per hari.

### Ajukan Izin / Sakit

1. Pilih jenis: **Sakit**, **Izin Keluarga**, atau **Dispensasi**.
2. Isi tanggal mulai & selesai (paling lama 7 hari ke belakang, periode maksimal 30 hari) dan alasan.
3. Lampirkan surat (foto JPG/PNG atau PDF, maksimal 5 MB). **Sakit lebih dari 2 hari wajib melampirkan surat.**
4. Tekan **Kirim ke Wali Kelas**. Pengajuan diteruskan ke wali kelas; hasil verifikasi muncul di daftar pengajuan dan notifikasi.

---

## Pertanyaan umum

**Data tidak berubah setelah guru mengisi absensi?**
Halaman memperbarui diri tiap 30–60 detik. Tunggu sebentar atau muat ulang halaman.

**Muncul pesan "Username/NIK atau password salah."?**
Periksa kembali NIK (16 digit) atau username. Setelah 10 kali gagal, login dibatasi sementara.
Bila tetap gagal, minta reset password ke Tata Usaha.

**Akun saya nonaktif?**
Hubungi Tata Usaha untuk mengaktifkan kembali.

**Data anak tidak sesuai (kelas/nama)?**
Data murid berasal dari data sekolah. Sampaikan ke Tata Usaha agar diperbaiki di sumbernya lalu disinkronkan.
