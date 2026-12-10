import type { Hari } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

// Query bersama portal Orang Tua. Kepemilikan anak dicek lebih dulu lewat lib/kepemilikan.ts.

const PILIH_JADWAL = {
  id: true,
  jamKeMulai: true,
  jamKeSelesai: true,
  jamMulai: true,
  jamSelesai: true,
  mapel: { select: { namaMapel: true } },
  guru: { select: { nama: true } },
} as const;

/** Anak-anak yang terhubung ke akun orang tua (untuk pemilih anak & kartu murid). */
export function daftarAnak(idAkunOrangTua: number) {
  return prisma.orangTuaMurid.findMany({
    where: { orangTua: { idAkun: idAkunOrangTua } },
    orderBy: { murid: { nama: "asc" } },
    select: {
      murid: {
        select: {
          id: true,
          nis: true,
          nama: true,
          aktif: true,
          kelas: { select: { namaKelas: true, waliKelas: { select: { nama: true } } } },
        },
      },
    },
  });
}

/** Jadwal pelajaran rombel pada satu hari, urut jam ke-. */
export function jadwalKelasPadaHari(idKelas: number, hari: Hari) {
  return prisma.jadwal.findMany({ where: { idKelas, hari }, orderBy: { jamKeMulai: "asc" }, select: PILIH_JADWAL });
}

/** Seluruh jadwal pelajaran rombel (Senin–Jumat), untuk tabel kehadiran per pekan/bulan. */
export function jadwalKelas(idKelas: number) {
  return prisma.jadwal.findMany({ where: { idKelas }, orderBy: { jamKeMulai: "asc" }, select: { ...PILIH_JADWAL, hari: true } });
}

/** Pengajuan izin yang disetujui dan bertumpang dengan rentang tanggal (keterangan di Riwayat Presensi). */
export function izinDisetujui(idMurid: number, dari: Date, sampai: Date) {
  return prisma.pengajuanIzin.findMany({
    where: { idMurid, status: "DISETUJUI", tanggalMulai: { lte: sampai }, tanggalSelesai: { gte: dari } },
    select: { jenis: true, tanggalMulai: true, tanggalSelesai: true },
  });
}

/** Record presensi per jam pelajaran seorang murid dalam rentang tanggal (kolom @db.Date). */
export function presensiPelajaran(idMurid: number, dari: Date, sampai: Date) {
  return prisma.absensiPelajaran.findMany({
    where: { idMurid, tanggal: { gte: dari, lte: sampai } },
    orderBy: [{ tanggal: "desc" }, { jadwal: { jamKeMulai: "asc" } }],
    select: {
      tanggal: true,
      status: true,
      waktuSubmit: true,
      jadwal: { select: PILIH_JADWAL },
      guruPencatat: { select: { nama: true } },
    },
  });
}

/** Catatan keterlambatan di gerbang seorang murid dalam rentang tanggal. */
export function keterlambatan(idMurid: number, dari: Date, sampai: Date) {
  return prisma.absensiHarian.findMany({
    where: { idMurid, tanggal: { gte: dari, lte: sampai } },
    select: {
      tanggal: true,
      jamDatang: true,
      pembinaanMulai: true,
      pembinaanDiselesaikanPada: true,
      guruPiket: { select: { nama: true } },
    },
  });
}

/** Presensi yang paling baru disimpan guru (kartu "Notifikasi & Aktivitas Terbaru"). */
export function presensiTerbaru(idMurid: number, jumlah: number) {
  return prisma.absensiPelajaran.findMany({
    where: { idMurid },
    orderBy: { waktuSubmit: "desc" },
    take: jumlah,
    select: {
      id: true,
      tanggal: true,
      status: true,
      waktuSubmit: true,
      jadwal: { select: { jamMulai: true, mapel: { select: { namaMapel: true } }, kelas: { select: { namaKelas: true } } } },
      guruPencatat: { select: { nama: true } },
    },
  });
}

/** Jam tiba murid yang tercatat terlambat pada tanggal-tanggal tertentu. */
export function jamTibaPadaTanggal(idMurid: number, daftarTanggal: Date[]) {
  return prisma.absensiHarian.findMany({
    where: { idMurid, tanggal: { in: daftarTanggal } },
    select: { tanggal: true, jamDatang: true },
  });
}

/**
 * Notifikasi untuk akun ini tentang murid tersebut. Notifikasi Alfa dilewati karena
 * record presensinya sudah tampil sendiri di daftar aktivitas.
 */
export function notifikasiTerbaru(idAkun: number, idMurid: number, jumlah: number) {
  return prisma.notifikasi.findMany({
    where: { idAkun, idMurid, jenis: { not: "ALFA" } },
    orderBy: { waktu: "desc" },
    take: jumlah,
    select: { id: true, jenis: true, judul: true, pesan: true, waktu: true },
  });
}
