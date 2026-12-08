import type { Prisma } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import * as izinRepo from "../../umum/izin.repository.js";
import type { DaftarPengajuanQuery, VerifikasiIzinBody } from "../../umum/izin.schema.js";
import { keTampilanPengajuan, verifikasiPengajuan } from "../../umum/izin.service.js";
import { idGuruDariAkun } from "../guru-ampu.bersama.js";
import * as repo from "./verifikasi-izin.repository.js";

/** Hanya wali kelas yang boleh membuka menu ini. */
async function guruWaliKelas(idAkun: number) {
  const idGuru = await idGuruDariAkun(idAkun);
  const kelas = await repo.kelasPerwalian(idGuru);
  if (kelas.length === 0) throw new AppError(403, "Menu Verifikasi Izin khusus untuk wali kelas.");
  return { idGuru, kelas: kelas.map((k) => k.namaKelas) };
}

/** Pengajuan izin murid di rombel perwalian guru ini. */
export async function daftar(idAkun: number, query: DaftarPengajuanQuery) {
  const { idGuru, kelas } = await guruWaliKelas(idAkun);
  const milikPerwalian: Prisma.PengajuanIzinWhereInput = { murid: { kelas: { idWaliKelas: idGuru } } };
  const where = query.status ? { ...milikPerwalian, status: query.status } : milikPerwalian;
  const [baris, total, perStatus] = await Promise.all([
    izinRepo.daftarPengajuan(where, keSkipTake(query.page, query.limit)),
    izinRepo.hitungPengajuan(where),
    izinRepo.hitungPerStatus(milikPerwalian),
  ]);
  return { kelas, perStatus, data: baris.map(keTampilanPengajuan), total, page: query.page, limit: query.limit };
}

export async function verifikasi(idAkun: number, id: number, body: VerifikasiIzinBody, sekarang: Date = new Date()) {
  const { idGuru } = await guruWaliKelas(idAkun);
  const pengajuan = await izinRepo.cariPengajuan(id);
  if (!pengajuan) throw new AppError(404, "Pengajuan izin tidak ditemukan.");
  if (pengajuan.murid.kelas.waliKelas?.id !== idGuru) throw new AppError(403, "Pengajuan ini bukan dari siswa perwalian Anda.");
  return verifikasiPengajuan(idAkun, pengajuan, body, sekarang);
}
