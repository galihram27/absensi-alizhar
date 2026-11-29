import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { rentangWaktu } from "../laporan.filter.js";
import type { FilterData } from "../laporan.schema.js";

function kondisi(filter: FilterData): Prisma.LogAktivitasWhereInput {
  const hasil: Prisma.LogAktivitasWhereInput = { waktu: rentangWaktu(filter) };
  if (filter.search) hasil.deskripsi = { contains: filter.search, mode: "insensitive" };
  return hasil;
}

export async function daftar(filter: FilterData, halaman?: { skip: number; take: number }) {
  return prisma.logAktivitas.findMany({
    where: kondisi(filter),
    orderBy: { waktu: "desc" },
    skip: halaman?.skip,
    take: halaman?.take,
    select: {
      id: true,
      jenis: true,
      deskripsi: true,
      waktu: true,
      akun: {
        select: {
          role: true,
          username: true,
          admin: { select: { nama: true } },
          guru: { select: { nama: true } },
          orangTua: { select: { nama: true } },
        },
      },
    },
  });
}

export async function hitung(filter: FilterData) {
  return prisma.logAktivitas.count({ where: kondisi(filter) });
}
