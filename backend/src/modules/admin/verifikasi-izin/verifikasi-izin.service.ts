import type { Prisma } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import * as izinRepo from "../../umum/izin.repository.js";
import type { VerifikasiIzinBody } from "../../umum/izin.schema.js";
import { idAkunWaliAktif, keTampilanPengajuan, verifikasiPengajuan } from "../../umum/izin.service.js";
import type { DaftarIzinAdminQuery } from "./verifikasi-izin.schema.js";
import * as repo from "./verifikasi-izin.repository.js";

function kondisiMurid(query: DaftarIzinAdminQuery): Prisma.PengajuanIzinWhereInput {
  const murid: Prisma.MuridWhereInput = {};
  if (query.idKelas) murid.idKelas = query.idKelas;
  if (query.search) murid.OR = [{ nama: { contains: query.search, mode: "insensitive" } }, { nis: { contains: query.search } }];
  return { murid };
}

/** Semua pengajuan; admin hanya boleh memverifikasi pengajuan dari rombel tanpa wali kelas berakun aktif. */
export async function daftar(query: DaftarIzinAdminQuery) {
  const dasar = kondisiMurid(query);
  const where = query.status ? { ...dasar, status: query.status } : dasar;
  const [baris, total, perStatus, kelas] = await Promise.all([
    izinRepo.daftarPengajuan(where, keSkipTake(query.page, query.limit)),
    izinRepo.hitungPengajuan(where),
    izinRepo.hitungPerStatus(dasar),
    repo.semuaKelas(),
  ]);
  return {
    opsiKelas: kelas.map((k) => ({ id: k.id, nama: k.namaKelas })),
    perStatus,
    data: baris.map((b) => ({ ...keTampilanPengajuan(b), bisaDiverifikasi: idAkunWaliAktif(b) === null })),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function verifikasi(idAkun: number, id: number, body: VerifikasiIzinBody, sekarang: Date = new Date()) {
  const pengajuan = await izinRepo.cariPengajuan(id);
  if (!pengajuan) throw new AppError(404, "Pengajuan izin tidak ditemukan.");
  if (idAkunWaliAktif(pengajuan) !== null) {
    throw new AppError(403, `Pengajuan ini diverifikasi oleh wali kelas ${pengajuan.murid.kelas.waliKelas!.nama}.`);
  }
  return verifikasiPengajuan(idAkun, pengajuan, body, sekarang);
}
