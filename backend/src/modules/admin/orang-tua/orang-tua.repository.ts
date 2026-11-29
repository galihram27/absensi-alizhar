import type { HubunganWali, Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";

export type FilterOrangTua = { search: string; idKelas?: number };

function kondisiDaftar(filter: FilterOrangTua): Prisma.OrangTuaWhereInput {
  const kondisi: Prisma.OrangTuaWhereInput = {};

  if (filter.idKelas) {
    kondisi.anak = { some: { murid: { idKelas: filter.idKelas } } };
  }

  if (filter.search) {
    const cari = filter.search;
    const hanyaAngka = cari.replace(/\D/g, "");
    const pilihan: Prisma.OrangTuaWhereInput[] = [
      { nama: { contains: cari, mode: "insensitive" } },
      { anak: { some: { murid: { nama: { contains: cari, mode: "insensitive" } } } } },
    ];
    // Pencarian angka: no. HP, NIS anak, atau NIK (minimal 4 digit agar tidak terlalu luas).
    if (hanyaAngka.length >= 4) {
      pilihan.push(
        { noHp: { contains: hanyaAngka } },
        { nik: { contains: hanyaAngka } },
        { anak: { some: { murid: { nis: { contains: hanyaAngka } } } } },
      );
    }
    kondisi.OR = pilihan;
  }

  return kondisi;
}

const pilihOrangTua = {
  id: true,
  nik: true,
  nama: true,
  email: true,
  noHp: true,
  akun: { select: { id: true, status: true } },
  anak: {
    select: {
      hubungan: true,
      murid: {
        select: {
          id: true,
          nis: true,
          nama: true,
          aktif: true,
          jenisKelamin: true,
          kelas: { select: { namaKelas: true, waliKelas: { select: { nama: true } } } },
        },
      },
    },
    orderBy: { idMurid: "asc" },
  },
} as const;

export async function daftar(filter: FilterOrangTua, halaman: { skip: number; take: number }) {
  return prisma.orangTua.findMany({
    where: kondisiDaftar(filter),
    orderBy: { nama: "asc" },
    select: pilihOrangTua,
    ...halaman,
  });
}

export async function hitung(filter: FilterOrangTua) {
  return prisma.orangTua.count({ where: kondisiDaftar(filter) });
}

/** Angka untuk kartu "Total Wali Murid" & "Terhubung WhatsApp" (seluruh data, tanpa filter). */
export async function hitungRingkasan() {
  const [total, punyaAkun, punyaNoHp] = await Promise.all([
    prisma.orangTua.count(),
    prisma.orangTua.count({ where: { idAkun: { not: null } } }),
    prisma.orangTua.count({ where: { noHp: { not: null } } }),
  ]);
  return { total, punyaAkun, punyaNoHp };
}

export async function cariById(id: number) {
  return prisma.orangTua.findUnique({ where: { id }, select: pilihOrangTua });
}

export async function cariIdDenganNik(nik: string) {
  const ortu = await prisma.orangTua.findUnique({ where: { nik }, select: { id: true } });
  return ortu?.id ?? null;
}

export async function cariIdDenganEmail(email: string) {
  const ortu = await prisma.orangTua.findUnique({ where: { email }, select: { id: true } });
  return ortu?.id ?? null;
}

/** Murid aktif dengan id yang diminta (untuk memastikan murid yang dipilih memang ada). */
export async function cariMuridAktif(idMurid: number[]) {
  return prisma.murid.findMany({ where: { id: { in: idMurid }, aktif: true }, select: { id: true, nama: true } });
}

export async function sudahTerhubung(idOrangTua: number, idMurid: number) {
  const relasi = await prisma.orangTuaMurid.findUnique({
    where: { idOrangTua_idMurid: { idOrangTua, idMurid } },
    select: { id: true },
  });
  return relasi !== null;
}

/** Buat orang tua + relasi anak (+ akun login bila diminta) dalam satu transaksi. */
export async function buat(data: {
  nik: string;
  nama: string;
  email: string | null;
  noHp: string | null;
  anak: { idMurid: number; hubungan: HubunganWali }[];
  passwordHashAkun: string | null;
}) {
  return prisma.orangTua.create({
    data: {
      nik: data.nik,
      nama: data.nama,
      email: data.email,
      noHp: data.noHp,
      anak: { create: data.anak },
      akun: data.passwordHashAkun
        ? { create: { role: "ORANG_TUA", passwordHash: data.passwordHashAkun, harusGantiPassword: true } }
        : undefined,
    },
    select: { id: true, idAkun: true },
  });
}

export async function perbarui(id: number, data: { nik?: string; nama?: string; email?: string | null; noHp?: string | null }) {
  await prisma.orangTua.update({ where: { id }, data });
}

export async function hubungkanMurid(idOrangTua: number, idMurid: number, hubungan: HubunganWali) {
  await prisma.orangTuaMurid.create({ data: { idOrangTua, idMurid, hubungan } });
}

export async function lepasMurid(idOrangTua: number, idMurid: number) {
  await prisma.orangTuaMurid.delete({ where: { idOrangTua_idMurid: { idOrangTua, idMurid } } });
}

/** Hapus orang tua beserta relasi anak & pengajuan izinnya (cascade) dan akun loginnya. */
export async function hapus(id: number, idAkun: number | null) {
  await prisma.$transaction(async (tx) => {
    await tx.orangTua.delete({ where: { id } });
    if (idAkun !== null) await tx.akun.delete({ where: { id: idAkun } });
  });
}
