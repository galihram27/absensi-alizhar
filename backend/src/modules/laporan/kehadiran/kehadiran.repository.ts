import { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { SQL_STATUS_HARIAN } from "../../../lib/statusKehadiran.js";
import { keTanggalDb } from "../../../lib/waktu.js";
import type { FilterData } from "../laporan.schema.js";

type Angka = bigint | number;

export type BarisRekapRombel = {
  id_kelas: number;
  nama_kelas: string;
  tingkat: number;
  jumlah_siswa: Angka;
  hadir: Angka;
  izin: Angka;
  sakit: Angka;
  alfa: Angka;
  total: Angka;
  terlambat: Angka;
};

export type BarisRincianMurid = {
  id_murid: number;
  nis: string;
  nama: string;
  aktif: boolean;
  hadir: Angka;
  izin: Angka;
  sakit: Angka;
  alfa: Angka;
  total: Angka;
  terlambat: Angka;
};

/** Syarat kelas: satu rombel, satu tingkat, atau semua. */
function syaratKelas(filter: Pick<FilterData, "tingkat" | "idKelas">) {
  if (filter.idKelas) return Prisma.sql`AND k.id_kelas = ${filter.idKelas}`;
  if (filter.tingkat) return Prisma.sql`AND k.tingkat = ${filter.tingkat}`;
  return Prisma.empty;
}

/**
 * Rekap per rombel dalam rentang tanggal. Satuan hitungan = hari-murid:
 * status harian tiap murid per tanggal diturunkan dengan aturan di lib/statusKehadiran.
 */
export async function rekapPerRombel(filter: FilterData) {
  const dari = keTanggalDb(filter.dari);
  const sampai = keTanggalDb(filter.sampai);

  return prisma.$queryRaw<BarisRekapRombel[]>`
    WITH harian AS (
      SELECT m.id_kelas, ap.id_murid, ap.tanggal, ${Prisma.raw(SQL_STATUS_HARIAN)} AS status
      FROM absensi_pelajaran ap
      JOIN murid m ON m.id_murid = ap.id_murid
      WHERE ap.tanggal BETWEEN ${dari} AND ${sampai}
      GROUP BY m.id_kelas, ap.id_murid, ap.tanggal
    ),
    rekap AS (
      SELECT id_kelas,
             COUNT(*) FILTER (WHERE status = 'HADIR') AS hadir,
             COUNT(*) FILTER (WHERE status = 'IZIN')  AS izin,
             COUNT(*) FILTER (WHERE status = 'SAKIT') AS sakit,
             COUNT(*) FILTER (WHERE status = 'ALFA')  AS alfa,
             COUNT(*) AS total
      FROM harian GROUP BY id_kelas
    ),
    telat AS (
      SELECT m.id_kelas, COUNT(*) AS jumlah
      FROM absensi_harian ah JOIN murid m ON m.id_murid = ah.id_murid
      WHERE ah.tanggal BETWEEN ${dari} AND ${sampai}
      GROUP BY m.id_kelas
    ),
    siswa AS (
      SELECT id_kelas, COUNT(*) FILTER (WHERE aktif) AS jumlah FROM murid GROUP BY id_kelas
    )
    SELECT k.id_kelas, k.nama_kelas, k.tingkat,
           COALESCE(siswa.jumlah, 0) AS jumlah_siswa,
           COALESCE(rekap.hadir, 0) AS hadir,
           COALESCE(rekap.izin, 0)  AS izin,
           COALESCE(rekap.sakit, 0) AS sakit,
           COALESCE(rekap.alfa, 0)  AS alfa,
           COALESCE(rekap.total, 0) AS total,
           COALESCE(telat.jumlah, 0) AS terlambat
    FROM kelas k
    LEFT JOIN rekap ON rekap.id_kelas = k.id_kelas
    LEFT JOIN telat ON telat.id_kelas = k.id_kelas
    LEFT JOIN siswa ON siswa.id_kelas = k.id_kelas
    WHERE TRUE ${syaratKelas(filter)}
    ORDER BY k.tingkat, k.nama_kelas`;
}

/** Rincian per murid dalam satu rombel (untuk "Unduh Rincian"). */
export async function rincianRombel(idKelas: number, dariTeks: string, sampaiTeks: string) {
  const dari = keTanggalDb(dariTeks);
  const sampai = keTanggalDb(sampaiTeks);

  return prisma.$queryRaw<BarisRincianMurid[]>`
    WITH harian AS (
      SELECT ap.id_murid, ap.tanggal, ${Prisma.raw(SQL_STATUS_HARIAN)} AS status
      FROM absensi_pelajaran ap
      JOIN murid m ON m.id_murid = ap.id_murid
      WHERE m.id_kelas = ${idKelas} AND ap.tanggal BETWEEN ${dari} AND ${sampai}
      GROUP BY ap.id_murid, ap.tanggal
    ),
    rekap AS (
      SELECT id_murid,
             COUNT(*) FILTER (WHERE status = 'HADIR') AS hadir,
             COUNT(*) FILTER (WHERE status = 'IZIN')  AS izin,
             COUNT(*) FILTER (WHERE status = 'SAKIT') AS sakit,
             COUNT(*) FILTER (WHERE status = 'ALFA')  AS alfa,
             COUNT(*) AS total
      FROM harian GROUP BY id_murid
    ),
    telat AS (
      SELECT ah.id_murid, COUNT(*) AS jumlah
      FROM absensi_harian ah
      WHERE ah.tanggal BETWEEN ${dari} AND ${sampai}
      GROUP BY ah.id_murid
    )
    SELECT m.id_murid, m.nis, m.nama, m.aktif,
           COALESCE(rekap.hadir, 0) AS hadir,
           COALESCE(rekap.izin, 0)  AS izin,
           COALESCE(rekap.sakit, 0) AS sakit,
           COALESCE(rekap.alfa, 0)  AS alfa,
           COALESCE(rekap.total, 0) AS total,
           COALESCE(telat.jumlah, 0) AS terlambat
    FROM murid m
    LEFT JOIN rekap ON rekap.id_murid = m.id_murid
    LEFT JOIN telat ON telat.id_murid = m.id_murid
    WHERE m.id_kelas = ${idKelas} AND (m.aktif OR rekap.total > 0)
    ORDER BY m.nama`;
}

export async function cariKelas(idKelas: number) {
  return prisma.kelas.findUnique({ where: { id: idKelas }, select: { id: true, namaKelas: true } });
}
