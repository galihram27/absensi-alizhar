-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "role" AS ENUM ('ADMIN', 'GURU', 'ORANG_TUA');

-- CreateEnum
CREATE TYPE "status_akun" AS ENUM ('AKTIF', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "hari" AS ENUM ('SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU');

-- CreateEnum
CREATE TYPE "status_harian" AS ENUM ('TERLAMBAT');

-- CreateEnum
CREATE TYPE "status_pelajaran" AS ENUM ('HADIR', 'SAKIT', 'IZIN', 'ALFA');

-- CreateEnum
CREATE TYPE "jenis_notifikasi" AS ENUM ('TERLAMBAT', 'ALFA', 'IZIN', 'SAKIT', 'PENGAJUAN_IZIN_BARU', 'IZIN_DISETUJUI', 'IZIN_DITOLAK');

-- CreateEnum
CREATE TYPE "jenis_kelamin" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- CreateEnum
CREATE TYPE "hubungan_wali" AS ENUM ('AYAH', 'IBU', 'WALI');

-- CreateEnum
CREATE TYPE "status_sinkronisasi" AS ENUM ('BERJALAN', 'SUKSES', 'GAGAL');

-- CreateEnum
CREATE TYPE "jenis_aktivitas" AS ENUM ('LOGIN', 'SINKRONISASI', 'PEMETAAN_ORANG_TUA', 'BUAT_AKUN', 'UBAH_AKUN', 'RESET_PASSWORD', 'HAPUS_AKUN', 'KELOLA_ORANG_TUA', 'SUBMIT_ABSENSI', 'CATAT_KETERLAMBATAN', 'AJUKAN_IZIN', 'VERIFIKASI_IZIN');

-- CreateEnum
CREATE TYPE "semester" AS ENUM ('GANJIL', 'GENAP');

-- CreateEnum
CREATE TYPE "jenis_izin" AS ENUM ('SAKIT', 'IZIN_KELUARGA', 'DISPENSASI');

-- CreateEnum
CREATE TYPE "status_pengajuan" AS ENUM ('MENUNGGU', 'DISETUJUI', 'DITOLAK');

-- CreateTable
CREATE TABLE "akun" (
    "id_akun" SERIAL NOT NULL,
    "username" VARCHAR(50),
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "role" NOT NULL,
    "status" "status_akun" NOT NULL DEFAULT 'AKTIF',
    "harus_ganti_password" BOOLEAN NOT NULL DEFAULT false,
    "terakhir_login" TIMESTAMPTZ,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "akun_pkey" PRIMARY KEY ("id_akun")
);

-- CreateTable
CREATE TABLE "admin" (
    "id_admin" SERIAL NOT NULL,
    "id_akun" INTEGER NOT NULL,
    "nama" VARCHAR(100) NOT NULL,

    CONSTRAINT "admin_pkey" PRIMARY KEY ("id_admin")
);

-- CreateTable
CREATE TABLE "guru" (
    "id_guru" SERIAL NOT NULL,
    "id_akun" INTEGER,
    "kode_sumber" VARCHAR(50),
    "nip" VARCHAR(30),
    "nama" VARCHAR(100) NOT NULL,
    "email" VARCHAR(100),
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "diperbarui_pada" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "guru_pkey" PRIMARY KEY ("id_guru")
);

-- CreateTable
CREATE TABLE "orang_tua" (
    "id_orang_tua" SERIAL NOT NULL,
    "id_akun" INTEGER,
    "nik" CHAR(16) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "email" VARCHAR(100),
    "no_hp" VARCHAR(20),
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diperbarui_pada" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "orang_tua_pkey" PRIMARY KEY ("id_orang_tua")
);

-- CreateTable
CREATE TABLE "orang_tua_murid" (
    "id_relasi" SERIAL NOT NULL,
    "id_orang_tua" INTEGER NOT NULL,
    "id_murid" INTEGER NOT NULL,
    "hubungan" "hubungan_wali",
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orang_tua_murid_pkey" PRIMARY KEY ("id_relasi")
);

-- CreateTable
CREATE TABLE "tahun_ajaran" (
    "id_tahun_ajaran" SERIAL NOT NULL,
    "nama" VARCHAR(9) NOT NULL,
    "semester" "semester" NOT NULL,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tahun_ajaran_pkey" PRIMARY KEY ("id_tahun_ajaran")
);

-- CreateTable
CREATE TABLE "kelas" (
    "id_kelas" SERIAL NOT NULL,
    "nama_kelas" VARCHAR(10) NOT NULL,
    "tingkat" SMALLINT NOT NULL,
    "id_wali_kelas" INTEGER,

    CONSTRAINT "kelas_pkey" PRIMARY KEY ("id_kelas")
);

-- CreateTable
CREATE TABLE "mata_pelajaran" (
    "id_mapel" SERIAL NOT NULL,
    "kode_sumber" VARCHAR(50),
    "nama_mapel" VARCHAR(100) NOT NULL,

    CONSTRAINT "mata_pelajaran_pkey" PRIMARY KEY ("id_mapel")
);

-- CreateTable
CREATE TABLE "ruang" (
    "id_ruang" SERIAL NOT NULL,
    "kode_sumber" VARCHAR(50),
    "nama_ruang" VARCHAR(50) NOT NULL,
    "gedung" VARCHAR(50),

    CONSTRAINT "ruang_pkey" PRIMARY KEY ("id_ruang")
);

-- CreateTable
CREATE TABLE "murid" (
    "id_murid" SERIAL NOT NULL,
    "nis" VARCHAR(20) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "id_kelas" INTEGER NOT NULL,
    "jenis_kelamin" "jenis_kelamin",
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "diperbarui_pada" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "murid_pkey" PRIMARY KEY ("id_murid")
);

-- CreateTable
CREATE TABLE "jadwal" (
    "id_jadwal" SERIAL NOT NULL,
    "id_guru" INTEGER NOT NULL,
    "id_kelas" INTEGER NOT NULL,
    "id_mapel" INTEGER NOT NULL,
    "id_ruang" INTEGER NOT NULL,
    "hari" "hari" NOT NULL,
    "jam_ke_mulai" SMALLINT NOT NULL,
    "jam_ke_selesai" SMALLINT NOT NULL,
    "jam_mulai" TIME(0) NOT NULL,
    "jam_selesai" TIME(0) NOT NULL,

    CONSTRAINT "jadwal_pkey" PRIMARY KEY ("id_jadwal")
);

-- CreateTable
CREATE TABLE "jadwal_piket" (
    "id_jadwal_piket" SERIAL NOT NULL,
    "id_guru" INTEGER NOT NULL,
    "hari" "hari" NOT NULL,

    CONSTRAINT "jadwal_piket_pkey" PRIMARY KEY ("id_jadwal_piket")
);

-- CreateTable
CREATE TABLE "absensi_harian" (
    "id_absensi" SERIAL NOT NULL,
    "id_murid" INTEGER NOT NULL,
    "id_guru_piket" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "jam_datang" TIME(0) NOT NULL,
    "status" "status_harian" NOT NULL DEFAULT 'TERLAMBAT',
    "pembinaan_mulai" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pembinaan_diselesaikan_pada" TIMESTAMPTZ,
    "catatan" TEXT,
    "dibuat_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "absensi_harian_pkey" PRIMARY KEY ("id_absensi")
);

-- CreateTable
CREATE TABLE "absensi_pelajaran" (
    "id_absensi" SERIAL NOT NULL,
    "id_murid" INTEGER NOT NULL,
    "id_jadwal" INTEGER NOT NULL,
    "tanggal" DATE NOT NULL,
    "status" "status_pelajaran" NOT NULL,
    "waktu_submit" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_guru_pencatat" INTEGER NOT NULL,

    CONSTRAINT "absensi_pelajaran_pkey" PRIMARY KEY ("id_absensi")
);

-- CreateTable
CREATE TABLE "pengajuan_izin" (
    "id_pengajuan" SERIAL NOT NULL,
    "id_orang_tua" INTEGER NOT NULL,
    "id_murid" INTEGER NOT NULL,
    "jenis" "jenis_izin" NOT NULL,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE NOT NULL,
    "alasan" VARCHAR(250) NOT NULL,
    "lampiran_path" VARCHAR(255),
    "lampiran_nama" VARCHAR(255),
    "lampiran_mime" VARCHAR(50),
    "lampiran_ukuran" INTEGER,
    "status" "status_pengajuan" NOT NULL DEFAULT 'MENUNGGU',
    "id_verifikator" INTEGER,
    "diverifikasi_pada" TIMESTAMPTZ,
    "catatan_verifikasi" VARCHAR(255),
    "diajukan_pada" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengajuan_izin_pkey" PRIMARY KEY ("id_pengajuan")
);

-- CreateTable
CREATE TABLE "notifikasi" (
    "id_notifikasi" SERIAL NOT NULL,
    "id_akun" INTEGER NOT NULL,
    "id_murid" INTEGER,
    "jenis" "jenis_notifikasi" NOT NULL,
    "judul" VARCHAR(150) NOT NULL,
    "pesan" TEXT NOT NULL,
    "tautan" VARCHAR(255),
    "waktu" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sudah_dibaca" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "notifikasi_pkey" PRIMARY KEY ("id_notifikasi")
);

-- CreateTable
CREATE TABLE "log_sinkronisasi" (
    "id_sinkronisasi" SERIAL NOT NULL,
    "id_akun" INTEGER,
    "sumber" VARCHAR(20) NOT NULL,
    "status" "status_sinkronisasi" NOT NULL DEFAULT 'BERJALAN',
    "waktu_mulai" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waktu_selesai" TIMESTAMPTZ,
    "jumlah_ditambah" INTEGER NOT NULL DEFAULT 0,
    "jumlah_diperbarui" INTEGER NOT NULL DEFAULT 0,
    "jumlah_dinonaktifkan" INTEGER NOT NULL DEFAULT 0,
    "pesan" TEXT,

    CONSTRAINT "log_sinkronisasi_pkey" PRIMARY KEY ("id_sinkronisasi")
);

-- CreateTable
CREATE TABLE "log_aktivitas" (
    "id_aktivitas" SERIAL NOT NULL,
    "id_akun" INTEGER,
    "jenis" "jenis_aktivitas" NOT NULL,
    "deskripsi" VARCHAR(255) NOT NULL,
    "entitas" VARCHAR(50),
    "id_entitas" INTEGER,
    "waktu" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_aktivitas_pkey" PRIMARY KEY ("id_aktivitas")
);

-- CreateIndex
CREATE UNIQUE INDEX "akun_username_key" ON "akun"("username");

-- CreateIndex
CREATE UNIQUE INDEX "admin_id_akun_key" ON "admin"("id_akun");

-- CreateIndex
CREATE UNIQUE INDEX "guru_id_akun_key" ON "guru"("id_akun");

-- CreateIndex
CREATE UNIQUE INDEX "guru_kode_sumber_key" ON "guru"("kode_sumber");

-- CreateIndex
CREATE UNIQUE INDEX "guru_nip_key" ON "guru"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "orang_tua_id_akun_key" ON "orang_tua"("id_akun");

-- CreateIndex
CREATE UNIQUE INDEX "orang_tua_nik_key" ON "orang_tua"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "orang_tua_email_key" ON "orang_tua"("email");

-- CreateIndex
CREATE INDEX "orang_tua_murid_id_murid_idx" ON "orang_tua_murid"("id_murid");

-- CreateIndex
CREATE UNIQUE INDEX "orang_tua_murid_id_orang_tua_id_murid_key" ON "orang_tua_murid"("id_orang_tua", "id_murid");

-- CreateIndex
CREATE UNIQUE INDEX "tahun_ajaran_nama_semester_key" ON "tahun_ajaran"("nama", "semester");

-- CreateIndex
CREATE UNIQUE INDEX "kelas_nama_kelas_key" ON "kelas"("nama_kelas");

-- CreateIndex
CREATE INDEX "kelas_tingkat_idx" ON "kelas"("tingkat");

-- CreateIndex
CREATE INDEX "kelas_id_wali_kelas_idx" ON "kelas"("id_wali_kelas");

-- CreateIndex
CREATE UNIQUE INDEX "mata_pelajaran_kode_sumber_key" ON "mata_pelajaran"("kode_sumber");

-- CreateIndex
CREATE UNIQUE INDEX "ruang_kode_sumber_key" ON "ruang"("kode_sumber");

-- CreateIndex
CREATE UNIQUE INDEX "murid_nis_key" ON "murid"("nis");

-- CreateIndex
CREATE INDEX "murid_id_kelas_idx" ON "murid"("id_kelas");

-- CreateIndex
CREATE INDEX "murid_nama_idx" ON "murid"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "jadwal_id_kelas_hari_jam_mulai_key" ON "jadwal"("id_kelas", "hari", "jam_mulai");

-- CreateIndex
CREATE UNIQUE INDEX "jadwal_id_guru_hari_jam_mulai_key" ON "jadwal"("id_guru", "hari", "jam_mulai");

-- CreateIndex
CREATE UNIQUE INDEX "jadwal_id_ruang_hari_jam_mulai_key" ON "jadwal"("id_ruang", "hari", "jam_mulai");

-- CreateIndex
CREATE UNIQUE INDEX "jadwal_piket_id_guru_hari_key" ON "jadwal_piket"("id_guru", "hari");

-- CreateIndex
CREATE INDEX "absensi_harian_tanggal_idx" ON "absensi_harian"("tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "absensi_harian_id_murid_tanggal_key" ON "absensi_harian"("id_murid", "tanggal");

-- CreateIndex
CREATE INDEX "absensi_pelajaran_tanggal_idx" ON "absensi_pelajaran"("tanggal");

-- CreateIndex
CREATE INDEX "absensi_pelajaran_id_jadwal_tanggal_idx" ON "absensi_pelajaran"("id_jadwal", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "absensi_pelajaran_id_murid_id_jadwal_tanggal_key" ON "absensi_pelajaran"("id_murid", "id_jadwal", "tanggal");

-- CreateIndex
CREATE INDEX "pengajuan_izin_id_murid_tanggal_mulai_idx" ON "pengajuan_izin"("id_murid", "tanggal_mulai");

-- CreateIndex
CREATE INDEX "pengajuan_izin_status_idx" ON "pengajuan_izin"("status");

-- CreateIndex
CREATE INDEX "notifikasi_id_akun_sudah_dibaca_idx" ON "notifikasi"("id_akun", "sudah_dibaca");

-- CreateIndex
CREATE INDEX "notifikasi_waktu_idx" ON "notifikasi"("waktu");

-- CreateIndex
CREATE INDEX "log_sinkronisasi_waktu_mulai_idx" ON "log_sinkronisasi"("waktu_mulai");

-- CreateIndex
CREATE INDEX "log_aktivitas_waktu_idx" ON "log_aktivitas"("waktu");

-- AddForeignKey
ALTER TABLE "admin" ADD CONSTRAINT "admin_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guru" ADD CONSTRAINT "guru_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orang_tua" ADD CONSTRAINT "orang_tua_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orang_tua_murid" ADD CONSTRAINT "orang_tua_murid_id_orang_tua_fkey" FOREIGN KEY ("id_orang_tua") REFERENCES "orang_tua"("id_orang_tua") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orang_tua_murid" ADD CONSTRAINT "orang_tua_murid_id_murid_fkey" FOREIGN KEY ("id_murid") REFERENCES "murid"("id_murid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_id_wali_kelas_fkey" FOREIGN KEY ("id_wali_kelas") REFERENCES "guru"("id_guru") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "murid" ADD CONSTRAINT "murid_id_kelas_fkey" FOREIGN KEY ("id_kelas") REFERENCES "kelas"("id_kelas") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jadwal" ADD CONSTRAINT "jadwal_id_guru_fkey" FOREIGN KEY ("id_guru") REFERENCES "guru"("id_guru") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jadwal" ADD CONSTRAINT "jadwal_id_kelas_fkey" FOREIGN KEY ("id_kelas") REFERENCES "kelas"("id_kelas") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jadwal" ADD CONSTRAINT "jadwal_id_mapel_fkey" FOREIGN KEY ("id_mapel") REFERENCES "mata_pelajaran"("id_mapel") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jadwal" ADD CONSTRAINT "jadwal_id_ruang_fkey" FOREIGN KEY ("id_ruang") REFERENCES "ruang"("id_ruang") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jadwal_piket" ADD CONSTRAINT "jadwal_piket_id_guru_fkey" FOREIGN KEY ("id_guru") REFERENCES "guru"("id_guru") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi_harian" ADD CONSTRAINT "absensi_harian_id_murid_fkey" FOREIGN KEY ("id_murid") REFERENCES "murid"("id_murid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi_harian" ADD CONSTRAINT "absensi_harian_id_guru_piket_fkey" FOREIGN KEY ("id_guru_piket") REFERENCES "guru"("id_guru") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi_pelajaran" ADD CONSTRAINT "absensi_pelajaran_id_murid_fkey" FOREIGN KEY ("id_murid") REFERENCES "murid"("id_murid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi_pelajaran" ADD CONSTRAINT "absensi_pelajaran_id_jadwal_fkey" FOREIGN KEY ("id_jadwal") REFERENCES "jadwal"("id_jadwal") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absensi_pelajaran" ADD CONSTRAINT "absensi_pelajaran_id_guru_pencatat_fkey" FOREIGN KEY ("id_guru_pencatat") REFERENCES "guru"("id_guru") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajuan_izin" ADD CONSTRAINT "pengajuan_izin_id_orang_tua_fkey" FOREIGN KEY ("id_orang_tua") REFERENCES "orang_tua"("id_orang_tua") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajuan_izin" ADD CONSTRAINT "pengajuan_izin_id_murid_fkey" FOREIGN KEY ("id_murid") REFERENCES "murid"("id_murid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajuan_izin" ADD CONSTRAINT "pengajuan_izin_id_verifikator_fkey" FOREIGN KEY ("id_verifikator") REFERENCES "akun"("id_akun") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifikasi" ADD CONSTRAINT "notifikasi_id_murid_fkey" FOREIGN KEY ("id_murid") REFERENCES "murid"("id_murid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_sinkronisasi" ADD CONSTRAINT "log_sinkronisasi_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_aktivitas" ADD CONSTRAINT "log_aktivitas_id_akun_fkey" FOREIGN KEY ("id_akun") REFERENCES "akun"("id_akun") ON DELETE SET NULL ON UPDATE CASCADE;

