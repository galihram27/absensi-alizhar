import type { Hari, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

// Query yang dipakai bersama oleh fitur-fitur portal Guru Piket.

export async function cariGuru(idAkun: number) {
  return prisma.guru.findUnique({ where: { idAkun }, select: { id: true, nama: true } });
}

export async function piketPadaHari(idGuru: number, hari: Hari) {
  const jadwal = await prisma.jadwalPiket.findUnique({ where: { idGuru_hari: { idGuru, hari } } });
  return jadwal !== null;
}

/** Data satu catatan keterlambatan beserta murid, kelas, dan guru piket pencatatnya. */
export const PILIH_KETERLAMBATAN = {
  id: true,
  tanggal: true,
  jamDatang: true,
  pembinaanMulai: true,
  pembinaanDiselesaikanPada: true,
  catatan: true,
  murid: { select: { id: true, nis: true, nama: true, kelas: { select: { namaKelas: true, tingkat: true } } } },
  guruPiket: { select: { nama: true } },
} satisfies Prisma.AbsensiHarianSelect;

export async function daftarKeterlambatan(
  where: Prisma.AbsensiHarianWhereInput,
  halaman?: { skip: number; take: number },
) {
  return prisma.absensiHarian.findMany({
    where,
    orderBy: [{ tanggal: "desc" }, { jamDatang: "desc" }],
    skip: halaman?.skip,
    take: halaman?.take,
    select: PILIH_KETERLAMBATAN,
  });
}

export async function hitungKeterlambatan(where: Prisma.AbsensiHarianWhereInput) {
  return prisma.absensiHarian.count({ where });
}

/** Jumlah keterlambatan per murid di antara dua tanggal (inklusif). */
export async function akumulasiPerMurid(dari: Date, sampai: Date, daftarIdMurid?: number[]) {
  const baris = await prisma.absensiHarian.groupBy({
    by: ["idMurid"],
    where: { tanggal: { gte: dari, lte: sampai }, ...(daftarIdMurid ? { idMurid: { in: daftarIdMurid } } : {}) },
    _count: { _all: true },
  });
  return new Map(baris.map((b) => [b.idMurid, b._count._all]));
}
