import { prisma } from "../../../lib/prisma.js";
import { PILIH_KETERLAMBATAN } from "../guru-piket.repository.js";

const JUMLAH_HASIL_CARI = 8;

/** Murid aktif yang nama atau NIS-nya memuat kata kunci. */
export async function cariMurid(kataKunci: string) {
  return prisma.murid.findMany({
    where: {
      aktif: true,
      OR: [{ nama: { contains: kataKunci, mode: "insensitive" } }, { nis: { contains: kataKunci } }],
    },
    orderBy: { nama: "asc" },
    take: JUMLAH_HASIL_CARI,
    select: { id: true, nis: true, nama: true, kelas: { select: { namaKelas: true } } },
  });
}

export async function cariMuridDenganId(idMurid: number) {
  return prisma.murid.findUnique({ where: { id: idMurid }, select: { id: true, nama: true, aktif: true } });
}

/** Catatan keterlambatan murid-murid pada satu tanggal (jam datangnya). */
export async function keterlambatanPadaTanggal(daftarIdMurid: number[], tanggal: Date) {
  return prisma.absensiHarian.findMany({
    where: { idMurid: { in: daftarIdMurid }, tanggal },
    select: { idMurid: true, jamDatang: true },
  });
}

export async function buatKeterlambatan(data: {
  idMurid: number;
  idGuruPiket: number;
  tanggal: Date;
  jamDatang: Date;
  pembinaanMulai: Date;
  catatan: string | null;
}) {
  return prisma.absensiHarian.create({ data, select: PILIH_KETERLAMBATAN });
}

export async function cariKeterlambatan(id: number) {
  return prisma.absensiHarian.findUnique({ where: { id }, select: PILIH_KETERLAMBATAN });
}

export async function selesaikanPembinaan(id: number, waktu: Date) {
  return prisma.absensiHarian.update({ where: { id }, data: { pembinaanDiselesaikanPada: waktu }, select: PILIH_KETERLAMBATAN });
}
