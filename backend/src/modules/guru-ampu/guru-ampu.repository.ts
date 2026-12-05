import { prisma } from "../../lib/prisma.js";

// Query yang dipakai bersama oleh fitur-fitur portal Guru Ampu (dashboard, jadwal).

export async function cariIdGuru(idAkun: number) {
  const guru = await prisma.guru.findUnique({ where: { idAkun }, select: { id: true } });
  return guru?.id ?? null;
}

/** Semua jadwal mengajar guru dalam sepekan, beserta kelas, mapel, dan ruang. */
export async function jadwalGuru(idGuru: number) {
  return prisma.jadwal.findMany({
    where: { idGuru },
    orderBy: { jamMulai: "asc" },
    select: {
      id: true,
      hari: true,
      jamKeMulai: true,
      jamKeSelesai: true,
      jamMulai: true,
      jamSelesai: true,
      kelas: { select: { id: true, namaKelas: true } },
      mapel: { select: { id: true, namaMapel: true } },
      ruang: { select: { namaRuang: true, gedung: true } },
    },
  });
}

export async function jumlahSiswaAktifPerKelas(daftarIdKelas: number[]) {
  return prisma.murid.groupBy({
    by: ["idKelas"],
    where: { aktif: true, idKelas: { in: daftarIdKelas } },
    _count: { _all: true },
  });
}

/** Pasangan jadwal + tanggal yang sudah punya record absensi (artinya presensi sesi itu sudah diisi). */
export async function sesiSudahDiabsen(idGuru: number, dari: Date, sampai: Date) {
  return prisma.absensiPelajaran.groupBy({
    by: ["idJadwal", "tanggal"],
    where: { jadwal: { idGuru }, tanggal: { gte: dari, lte: sampai } },
  });
}

/** Jumlah record absensi per tanggal & status untuk sesi-sesi yang diampu guru. */
export async function rekapStatusPerTanggal(idGuru: number, dari: Date, sampai: Date) {
  return prisma.absensiPelajaran.groupBy({
    by: ["tanggal", "status"],
    where: { jadwal: { idGuru }, tanggal: { gte: dari, lte: sampai } },
    _count: { _all: true },
  });
}
