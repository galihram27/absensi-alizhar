import type { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";

export type FilterMurid = { search: string; status: "semua" | "aktif" | "nonaktif" };

export async function daftarKelas(tingkat?: number) {
  return prisma.kelas.findMany({
    where: tingkat ? { tingkat } : {},
    orderBy: [{ tingkat: "asc" }, { namaKelas: "asc" }],
    select: { id: true, namaKelas: true, tingkat: true, waliKelas: { select: { nama: true } } },
  });
}

/** Jumlah murid (semua & aktif) per kelas. */
export async function hitungMuridPerKelas() {
  const [semua, aktif] = await Promise.all([
    prisma.murid.groupBy({ by: ["idKelas"], _count: { _all: true } }),
    prisma.murid.groupBy({ by: ["idKelas"], where: { aktif: true }, _count: { _all: true } }),
  ]);
  return { semua, aktif };
}

export async function cariKelas(id: number) {
  return prisma.kelas.findUnique({
    where: { id },
    select: { id: true, namaKelas: true, tingkat: true, waliKelas: { select: { nama: true } } },
  });
}

function kondisiMurid(idKelas: number, filter: FilterMurid): Prisma.MuridWhereInput {
  const kondisi: Prisma.MuridWhereInput = { idKelas };
  if (filter.status === "aktif") kondisi.aktif = true;
  if (filter.status === "nonaktif") kondisi.aktif = false;
  if (filter.search) {
    kondisi.OR = [{ nama: { contains: filter.search, mode: "insensitive" } }, { nis: { contains: filter.search } }];
  }
  return kondisi;
}

const pilihMurid = { id: true, nis: true, nama: true, jenisKelamin: true, aktif: true } as const;

/** Daftar murid satu kelas; tanpa `halaman` = semua (untuk ekspor). */
export async function daftarMurid(idKelas: number, filter: FilterMurid, halaman?: { skip: number; take: number }) {
  return prisma.murid.findMany({
    where: kondisiMurid(idKelas, filter),
    orderBy: { nama: "asc" },
    select: pilihMurid,
    skip: halaman?.skip,
    take: halaman?.take,
  });
}

export async function hitungMurid(idKelas: number, filter: FilterMurid) {
  return prisma.murid.count({ where: kondisiMurid(idKelas, filter) });
}

/** Detail murid + orang tua terhubung (tanpa NIK). */
export async function detailMurid(id: number) {
  return prisma.murid.findUnique({
    where: { id },
    select: {
      ...pilihMurid,
      kelas: { select: { namaKelas: true, waliKelas: { select: { nama: true } } } },
      orangTua: {
        select: { hubungan: true, orangTua: { select: { id: true, nama: true, noHp: true, email: true } } },
        orderBy: { id: "asc" },
      },
    },
  });
}

/** Autocomplete murid aktif berdasarkan nama atau NIS (maks 10 hasil). */
export async function cariMurid(teks: string) {
  return prisma.murid.findMany({
    where: {
      aktif: true,
      OR: [{ nama: { contains: teks, mode: "insensitive" } }, { nis: { contains: teks } }],
    },
    orderBy: { nama: "asc" },
    take: 10,
    select: {
      id: true,
      nis: true,
      nama: true,
      jenisKelamin: true,
      kelas: { select: { namaKelas: true, waliKelas: { select: { nama: true } } } },
    },
  });
}

export async function daftarGuru(filter: { search: string; tanpaAkun: boolean }) {
  const kondisi: Prisma.GuruWhereInput = { aktif: true };
  if (filter.tanpaAkun) kondisi.idAkun = null;
  if (filter.search) kondisi.nama = { contains: filter.search, mode: "insensitive" };

  return prisma.guru.findMany({
    where: kondisi,
    orderBy: { nama: "asc" },
    take: 50,
    select: { id: true, nama: true, nip: true, email: true, idAkun: true },
  });
}
