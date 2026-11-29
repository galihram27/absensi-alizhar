import type { Prisma, Role, StatusAkun } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";

export type FilterAkun = { search: string; role?: Role; status?: StatusAkun };

function kondisiDaftar(filter: FilterAkun): Prisma.AkunWhereInput {
  const kondisi: Prisma.AkunWhereInput = {};
  if (filter.role) kondisi.role = filter.role;
  if (filter.status) kondisi.status = filter.status;

  if (filter.search) {
    const cari = { contains: filter.search, mode: "insensitive" as const };
    const pilihan: Prisma.AkunWhereInput[] = [
      { username: cari },
      { admin: { nama: cari } },
      { guru: { OR: [{ nama: cari }, { email: cari }] } },
      { orangTua: { OR: [{ nama: cari }, { email: cari }] } },
    ];
    // NIK hanya dicari bila kata kunci berupa angka minimal 4 digit.
    const angka = filter.search.replace(/\D/g, "");
    if (angka.length >= 4 && angka === filter.search) {
      pilihan.push({ orangTua: { nik: { contains: angka } } });
    }
    kondisi.OR = pilihan;
  }
  return kondisi;
}

const pilihAkun = {
  id: true,
  username: true,
  role: true,
  status: true,
  terakhirLogin: true,
  harusGantiPassword: true,
  admin: { select: { nama: true } },
  guru: {
    select: {
      id: true,
      nama: true,
      email: true,
      _count: { select: { jadwal: true, jadwalPiket: true } },
      kelasWali: { select: { namaKelas: true }, orderBy: { namaKelas: "asc" } },
    },
  },
  orangTua: {
    select: {
      id: true,
      nama: true,
      email: true,
      nik: true,
      anak: { select: { murid: { select: { kelas: { select: { namaKelas: true } } } } } },
    },
  },
} as const;

export async function daftar(filter: FilterAkun, halaman: { skip: number; take: number }) {
  return prisma.akun.findMany({
    where: kondisiDaftar(filter),
    orderBy: [{ role: "asc" }, { id: "asc" }],
    select: pilihAkun,
    ...halaman,
  });
}

export async function hitung(filter: FilterAkun) {
  return prisma.akun.count({ where: kondisiDaftar(filter) });
}

/** Jumlah akun per role untuk 4 kartu di atas tabel (tidak terpengaruh filter). */
export async function hitungPerRole() {
  return prisma.akun.groupBy({ by: ["role"], _count: { _all: true } });
}

export async function cariById(id: number) {
  return prisma.akun.findUnique({ where: { id }, select: pilihAkun });
}

/** Id akun pemilik username (tidak peka huruf besar/kecil), null bila belum dipakai. */
export async function cariIdDenganUsername(username: string) {
  const akun = await prisma.akun.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true },
  });
  return akun?.id ?? null;
}

export async function hitungAdminAktif() {
  return prisma.akun.count({ where: { role: "ADMIN", status: "AKTIF" } });
}

export async function cariGuru(id: number) {
  return prisma.guru.findUnique({ where: { id }, select: { id: true, nama: true, aktif: true, idAkun: true } });
}

export async function cariOrangTua(id: number) {
  return prisma.orangTua.findUnique({
    where: { id },
    select: { id: true, nama: true, idAkun: true, _count: { select: { anak: true } } },
  });
}

/** Guru aktif yang belum punya akun (untuk pilihan di form Tambah Akun). */
export async function kandidatGuru(search: string) {
  return prisma.guru.findMany({
    where: { aktif: true, idAkun: null, ...(search ? { nama: { contains: search, mode: "insensitive" } } : {}) },
    orderBy: { nama: "asc" },
    take: 20,
    select: { id: true, nama: true, nip: true, email: true },
  });
}

/** Orang tua yang belum punya akun dan sudah terhubung ke minimal 1 anak. */
export async function kandidatOrangTua(search: string) {
  return prisma.orangTua.findMany({
    where: {
      idAkun: null,
      anak: { some: {} },
      ...(search ? { nama: { contains: search, mode: "insensitive" } } : {}),
    },
    orderBy: { nama: "asc" },
    take: 20,
    select: {
      id: true,
      nama: true,
      nik: true,
      anak: { select: { murid: { select: { nama: true, kelas: { select: { namaKelas: true } } } } } },
    },
  });
}

export async function buatAkunAdmin(data: { nama: string; username: string; passwordHash: string }) {
  return prisma.akun.create({
    data: {
      username: data.username,
      passwordHash: data.passwordHash,
      role: "ADMIN",
      harusGantiPassword: true,
      admin: { create: { nama: data.nama } },
    },
    select: { id: true },
  });
}

export async function buatAkunGuru(data: { idGuru: number; username: string; passwordHash: string }) {
  return prisma.akun.create({
    data: {
      username: data.username,
      passwordHash: data.passwordHash,
      role: "GURU",
      harusGantiPassword: true,
      guru: { connect: { id: data.idGuru } },
    },
    select: { id: true },
  });
}

/** Akun orang tua tanpa username: login memakai NIK yang tersimpan di data orang tua. */
export async function buatAkunOrangTua(data: { idOrangTua: number; passwordHash: string }) {
  return prisma.akun.create({
    data: {
      passwordHash: data.passwordHash,
      role: "ORANG_TUA",
      harusGantiPassword: true,
      orangTua: { connect: { id: data.idOrangTua } },
    },
    select: { id: true },
  });
}

export async function perbarui(id: number, data: { username?: string; status?: StatusAkun }) {
  await prisma.akun.update({ where: { id }, data });
}

export async function setelPasswordSementara(id: number, passwordHash: string) {
  await prisma.akun.update({ where: { id }, data: { passwordHash, harusGantiPassword: true } });
}

/** Hapus akun. Profil guru/orang tua tetap ada (id_akun jadi NULL); profil admin ikut terhapus. */
export async function hapus(id: number) {
  await prisma.akun.delete({ where: { id } });
}
