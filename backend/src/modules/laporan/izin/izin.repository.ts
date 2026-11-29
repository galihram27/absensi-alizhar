import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { kondisiMurid } from "../laporan.filter.js";
import type { FilterData } from "../laporan.schema.js";
import { keTanggalDb } from "../../../lib/waktu.js";

/** Pengajuan yang periodenya beririsan dengan rentang laporan. */
function kondisi(filter: FilterData): Prisma.PengajuanIzinWhereInput {
  const hasil: Prisma.PengajuanIzinWhereInput = {
    tanggalMulai: { lte: keTanggalDb(filter.sampai) },
    tanggalSelesai: { gte: keTanggalDb(filter.dari) },
    murid: kondisiMurid({ tingkat: filter.tingkat, idKelas: filter.idKelas, search: "" }),
  };
  if (filter.search) {
    hasil.OR = [
      { murid: { nama: { contains: filter.search, mode: "insensitive" } } },
      { murid: { nis: { contains: filter.search } } },
      { orangTua: { nama: { contains: filter.search, mode: "insensitive" } } },
    ];
  }
  return hasil;
}

export async function daftar(filter: FilterData, halaman?: { skip: number; take: number }) {
  return prisma.pengajuanIzin.findMany({
    where: kondisi(filter),
    orderBy: { diajukanPada: "desc" },
    skip: halaman?.skip,
    take: halaman?.take,
    select: {
      id: true,
      jenis: true,
      tanggalMulai: true,
      tanggalSelesai: true,
      alasan: true,
      status: true,
      diajukanPada: true,
      lampiranNama: true,
      murid: { select: { nis: true, nama: true, kelas: { select: { namaKelas: true } } } },
      orangTua: { select: { nama: true } },
      verifikator: {
        select: { username: true, admin: { select: { nama: true } }, guru: { select: { nama: true } } },
      },
    },
  });
}

export async function hitung(filter: FilterData) {
  return prisma.pengajuanIzin.count({ where: kondisi(filter) });
}
