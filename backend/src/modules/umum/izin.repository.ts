import type { Prisma, StatusPengajuan } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

// Query pengajuan izin yang dipakai bersama portal Orang Tua, Guru (wali kelas), dan Admin.

export const PILIH_PENGAJUAN = {
  id: true,
  jenis: true,
  tanggalMulai: true,
  tanggalSelesai: true,
  alasan: true,
  lampiranNama: true,
  lampiranMime: true,
  lampiranUkuran: true,
  status: true,
  diajukanPada: true,
  diverifikasiPada: true,
  catatanVerifikasi: true,
  murid: {
    select: {
      id: true,
      nis: true,
      nama: true,
      kelas: {
        select: {
          id: true,
          namaKelas: true,
          waliKelas: { select: { id: true, nama: true, akun: { select: { id: true, status: true } } } },
        },
      },
    },
  },
  orangTua: { select: { nama: true, idAkun: true } },
  verifikator: { select: { username: true, guru: { select: { nama: true } }, admin: { select: { nama: true } } } },
} satisfies Prisma.PengajuanIzinSelect;

export type BarisPengajuan = Prisma.PengajuanIzinGetPayload<{ select: typeof PILIH_PENGAJUAN }>;

export function cariPengajuan(id: number) {
  return prisma.pengajuanIzin.findUnique({ where: { id }, select: { ...PILIH_PENGAJUAN, lampiranPath: true } });
}

export function daftarPengajuan(where: Prisma.PengajuanIzinWhereInput, halaman?: { skip: number; take: number }) {
  return prisma.pengajuanIzin.findMany({ where, select: PILIH_PENGAJUAN, orderBy: [{ diajukanPada: "desc" }, { id: "desc" }], ...halaman });
}

export function hitungPengajuan(where: Prisma.PengajuanIzinWhereInput) {
  return prisma.pengajuanIzin.count({ where });
}

/** Jumlah pengajuan per status (untuk angka di tab filter). */
export async function hitungPerStatus(where: Prisma.PengajuanIzinWhereInput) {
  const baris = await prisma.pengajuanIzin.groupBy({ by: ["status"], where, _count: { _all: true } });
  const hasil: Record<StatusPengajuan, number> = { MENUNGGU: 0, DISETUJUI: 0, DITOLAK: 0 };
  for (const b of baris) hasil[b.status] = b._count._all;
  return hasil;
}

/**
 * Ubah status hanya bila masih MENUNGGU. Mengembalikan jumlah baris yang berubah:
 * 0 berarti pengajuan sudah diverifikasi orang lain lebih dulu.
 */
export async function verifikasi(
  id: number,
  data: { status: StatusPengajuan; idVerifikator: number; diverifikasiPada: Date; catatanVerifikasi: string | null },
) {
  const hasil = await prisma.pengajuanIzin.updateMany({ where: { id, status: "MENUNGGU" }, data });
  return hasil.count;
}

/** Jam pelajaran yang sudah tersimpan Alfa dalam periode izin (untuk peringatan ke wali kelas). */
export function alfaDalamPeriode(idMurid: number, dari: Date, sampai: Date) {
  return prisma.absensiPelajaran.findMany({
    where: { idMurid, status: "ALFA", tanggal: { gte: dari, lte: sampai } },
    orderBy: [{ tanggal: "asc" }, { jadwal: { jamKeMulai: "asc" } }],
    select: { tanggal: true, jadwal: { select: { jamKeMulai: true, jamKeSelesai: true, mapel: { select: { namaMapel: true } } } } },
  });
}

/** Akun admin aktif (penerima notifikasi bila rombel tidak punya wali kelas berakun). */
export function akunAdminAktif() {
  return prisma.akun.findMany({ where: { role: "ADMIN", status: "AKTIF" }, select: { id: true } });
}
