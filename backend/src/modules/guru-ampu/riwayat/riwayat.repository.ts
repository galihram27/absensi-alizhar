import { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { keTanggalDb } from "../../../lib/waktu.js";
import type { FilterSesi } from "./riwayat.schema.js";

// Satu "sesi" riwayat = satu jadwal pada satu tanggal yang sudah punya record absensi.

type BarisRekapSesi = {
  id_jadwal: number;
  tanggal: Date;
  jam_ke_mulai: number;
  jam_ke_selesai: number;
  jam_mulai: Date;
  jam_selesai: Date;
  nama_kelas: string;
  nama_mapel: string;
  total: number;
  hadir: number;
  izin: number;
  sakit: number;
  alfa: number;
};

function kondisi(idGuru: number, filter: FilterSesi) {
  const kelas = filter.idKelas ? Prisma.sql`AND j.id_kelas = ${filter.idKelas}` : Prisma.empty;
  return Prisma.sql`j.id_guru = ${idGuru}
    AND ap.tanggal BETWEEN ${keTanggalDb(filter.dari)}::date AND ${keTanggalDb(filter.sampai)}::date
    ${kelas}`;
}

/** Rekap Hadir/Izin/Sakit/Alfa per sesi, terbaru dulu. Tanpa `halaman` = semua (untuk ekspor). */
export async function rekapPerSesi(idGuru: number, filter: FilterSesi, halaman?: { skip: number; take: number }) {
  const batas = halaman ? Prisma.sql`LIMIT ${halaman.take} OFFSET ${halaman.skip}` : Prisma.empty;
  return prisma.$queryRaw<BarisRekapSesi[]>`
    SELECT ap.id_jadwal, ap.tanggal, j.jam_ke_mulai, j.jam_ke_selesai, j.jam_mulai, j.jam_selesai,
           k.nama_kelas, mp.nama_mapel,
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE ap.status = 'HADIR')::int AS hadir,
           COUNT(*) FILTER (WHERE ap.status = 'IZIN')::int AS izin,
           COUNT(*) FILTER (WHERE ap.status = 'SAKIT')::int AS sakit,
           COUNT(*) FILTER (WHERE ap.status = 'ALFA')::int AS alfa
    FROM absensi_pelajaran ap
    JOIN jadwal j ON j.id_jadwal = ap.id_jadwal
    JOIN kelas k ON k.id_kelas = j.id_kelas
    JOIN mata_pelajaran mp ON mp.id_mapel = j.id_mapel
    WHERE ${kondisi(idGuru, filter)}
    GROUP BY ap.id_jadwal, ap.tanggal, j.jam_ke_mulai, j.jam_ke_selesai, j.jam_mulai, j.jam_selesai, k.nama_kelas, mp.nama_mapel
    ORDER BY ap.tanggal DESC, j.jam_mulai DESC
    ${batas}`;
}

export async function hitungSesi(idGuru: number, filter: FilterSesi) {
  const [hasil] = await prisma.$queryRaw<{ jumlah: number }[]>`
    SELECT COUNT(*)::int AS jumlah FROM (
      SELECT 1 FROM absensi_pelajaran ap
      JOIN jadwal j ON j.id_jadwal = ap.id_jadwal
      WHERE ${kondisi(idGuru, filter)}
      GROUP BY ap.id_jadwal, ap.tanggal
    ) sesi`;
  return hasil?.jumlah ?? 0;
}

/** Presensi tiap murid pada satu sesi (termasuk murid yang kini sudah tidak aktif). */
export async function presensiSesi(idJadwal: number, tanggal: Date) {
  return prisma.absensiPelajaran.findMany({
    where: { idJadwal, tanggal },
    orderBy: { murid: { nama: "asc" } },
    select: {
      status: true,
      waktuSubmit: true,
      murid: { select: { id: true, nis: true, nama: true, jenisKelamin: true } },
    },
  });
}
