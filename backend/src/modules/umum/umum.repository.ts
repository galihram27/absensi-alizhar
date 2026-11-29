import { prisma } from "../../lib/prisma.js";

export async function hitungMuridAktif() {
  return prisma.murid.count({ where: { aktif: true } });
}

export async function ambilTahunAjaranAktif() {
  return prisma.tahunAjaran.findFirst({ where: { aktif: true }, orderBy: { tanggalMulai: "desc" } });
}

export async function daftarNotifikasi(idAkun: number, opsi: { belumDibaca: boolean; limit: number }) {
  return prisma.notifikasi.findMany({
    where: { idAkun, ...(opsi.belumDibaca ? { sudahDibaca: false } : {}) },
    orderBy: { waktu: "desc" },
    take: opsi.limit,
    select: { id: true, jenis: true, judul: true, pesan: true, tautan: true, waktu: true, sudahDibaca: true },
  });
}

export async function hitungNotifikasiBelumDibaca(idAkun: number) {
  return prisma.notifikasi.count({ where: { idAkun, sudahDibaca: false } });
}

/** Mengembalikan jumlah baris yang berubah (0 bila notifikasi bukan milik akun ini). */
export async function tandaiNotifikasiDibaca(idAkun: number, idNotifikasi: number) {
  const hasil = await prisma.notifikasi.updateMany({ where: { id: idNotifikasi, idAkun }, data: { sudahDibaca: true } });
  return hasil.count;
}

export async function tandaiSemuaNotifikasiDibaca(idAkun: number) {
  const hasil = await prisma.notifikasi.updateMany({ where: { idAkun, sudahDibaca: false }, data: { sudahDibaca: true } });
  return hasil.count;
}
