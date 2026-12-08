import type { JenisIzin } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import { PILIH_PENGAJUAN } from "../../umum/izin.repository.js";

export function idOrangTuaDariAkun(idAkun: number) {
  return prisma.orangTua.findUnique({ where: { idAkun }, select: { id: true } });
}

/** Pengajuan murid itu yang masih menunggu/disetujui dan periodenya beririsan dengan [mulai, selesai]. */
export function pengajuanBertumpang(idMurid: number, mulai: Date, selesai: Date) {
  return prisma.pengajuanIzin.findFirst({
    where: {
      idMurid,
      status: { in: ["MENUNGGU", "DISETUJUI"] },
      tanggalMulai: { lte: selesai },
      tanggalSelesai: { gte: mulai },
    },
    select: { jenis: true, status: true, tanggalMulai: true, tanggalSelesai: true },
  });
}

export function buatPengajuan(data: {
  idOrangTua: number;
  idMurid: number;
  jenis: JenisIzin;
  tanggalMulai: Date;
  tanggalSelesai: Date;
  alasan: string;
  lampiran: { path: string; nama: string; mime: string; ukuran: number } | null;
  diajukanPada: Date;
}) {
  return prisma.pengajuanIzin.create({
    data: {
      idOrangTua: data.idOrangTua,
      idMurid: data.idMurid,
      jenis: data.jenis,
      tanggalMulai: data.tanggalMulai,
      tanggalSelesai: data.tanggalSelesai,
      alasan: data.alasan,
      lampiranPath: data.lampiran?.path ?? null,
      lampiranNama: data.lampiran?.nama ?? null,
      lampiranMime: data.lampiran?.mime ?? null,
      lampiranUkuran: data.lampiran?.ukuran ?? null,
      diajukanPada: data.diajukanPada,
    },
    select: PILIH_PENGAJUAN,
  });
}
