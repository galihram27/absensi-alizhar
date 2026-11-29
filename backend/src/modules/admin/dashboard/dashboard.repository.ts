import { prisma } from "../../../lib/prisma.js";
import { SQL_STATUS_HARIAN } from "../../../lib/statusKehadiran.js";

/** Jumlah rombel & murid aktif per tingkat. */
export async function ringkasanPerTingkat() {
  return prisma.$queryRaw<{ tingkat: number; jumlah_kelas: bigint; jumlah_siswa: bigint }[]>`
    SELECT k.tingkat,
           COUNT(DISTINCT k.id_kelas) AS jumlah_kelas,
           COUNT(m.id_murid) FILTER (WHERE m.aktif) AS jumlah_siswa
    FROM kelas k
    LEFT JOIN murid m ON m.id_kelas = k.id_kelas
    GROUP BY k.tingkat
    ORDER BY k.tingkat`;
}

/** Jumlah murid aktif berstatus harian HADIR dan total murid yang tercatat, per tingkat, pada satu tanggal. */
export async function kehadiranHarianPerTingkat(tanggal: Date) {
  return prisma.$queryRawUnsafe<{ tingkat: number; hadir: bigint; total: bigint }[]>(
    `WITH harian AS (
       SELECT ap.id_murid, k.tingkat, ${SQL_STATUS_HARIAN} AS status
       FROM absensi_pelajaran ap
       JOIN murid m ON m.id_murid = ap.id_murid AND m.aktif
       JOIN kelas k ON k.id_kelas = m.id_kelas
       WHERE ap.tanggal = $1::date
       GROUP BY ap.id_murid, k.tingkat
     )
     SELECT tingkat, COUNT(*) FILTER (WHERE status = 'HADIR') AS hadir, COUNT(*) AS total
     FROM harian
     GROUP BY tingkat`,
    tanggal,
  );
}

/** Aktivitas terbaru (tanpa LOGIN agar tidak membanjiri kartu) beserta nama pelaku. */
export async function aktivitasTerbaru(limit: number) {
  return prisma.logAktivitas.findMany({
    where: { jenis: { not: "LOGIN" } },
    orderBy: { waktu: "desc" },
    take: limit,
    select: {
      id: true,
      idAkun: true,
      jenis: true,
      deskripsi: true,
      entitas: true,
      idEntitas: true,
      waktu: true,
      akun: {
        select: {
          username: true,
          admin: { select: { nama: true } },
          guru: { select: { nama: true } },
          orangTua: { select: { nama: true } },
        },
      },
    },
  });
}

export async function sinkronisasiTerakhir() {
  return prisma.logSinkronisasi.findFirst({
    orderBy: { waktuMulai: "desc" },
    select: { waktuMulai: true, waktuSelesai: true, status: true, pesan: true },
  });
}
