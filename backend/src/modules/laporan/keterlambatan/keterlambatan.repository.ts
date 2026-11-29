import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { kondisiMurid, rentangTanggal } from "../laporan.filter.js";
import type { FilterData } from "../laporan.schema.js";

function kondisi(filter: FilterData): Prisma.AbsensiHarianWhereInput {
  return { tanggal: rentangTanggal(filter), murid: kondisiMurid(filter) };
}

export async function daftar(filter: FilterData, halaman?: { skip: number; take: number }) {
  return prisma.absensiHarian.findMany({
    where: kondisi(filter),
    orderBy: [{ tanggal: "desc" }, { jamDatang: "asc" }],
    skip: halaman?.skip,
    take: halaman?.take,
    select: {
      id: true,
      tanggal: true,
      jamDatang: true,
      pembinaanMulai: true,
      pembinaanDiselesaikanPada: true,
      catatan: true,
      murid: { select: { nis: true, nama: true, kelas: { select: { namaKelas: true } } } },
      guruPiket: { select: { nama: true } },
    },
  });
}

export async function hitung(filter: FilterData) {
  return prisma.absensiHarian.count({ where: kondisi(filter) });
}
