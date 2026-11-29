import type { Semester } from "@prisma/client";
import { AppError } from "../../lib/AppError.js";
import { tanggalHariIni } from "../../lib/waktu.js";
import * as repo from "./umum.repository.js";

export type TahunAjaranAktif = {
  nama: string;
  semester: Semester;
  label: string; // "T.A. 2026/2027 • Semester Ganjil"
  tanggalMulai: string;
  tanggalSelesai: string;
  pekanKe: number | null; // null bila hari ini di luar rentang semester
};

function labelSemester(semester: Semester) {
  return semester === "GANJIL" ? "Ganjil" : "Genap";
}

/** Pekan ke-n sejak tanggal mulai semester (PLAN.md §4 no. 6). */
export function hitungPekanKe(tanggal: string, mulai: string, selesai: string): number | null {
  if (tanggal < mulai || tanggal > selesai) return null;
  const selisihHari = Math.round((Date.parse(`${tanggal}T00:00:00Z`) - Date.parse(`${mulai}T00:00:00Z`)) / 86_400_000);
  return Math.floor(selisihHari / 7) + 1;
}

export async function ambilTahunAjaranAktif(sekarang: Date = new Date()): Promise<TahunAjaranAktif | null> {
  const ta = await repo.ambilTahunAjaranAktif();
  if (!ta) return null;
  const mulai = ta.tanggalMulai.toISOString().slice(0, 10);
  const selesai = ta.tanggalSelesai.toISOString().slice(0, 10);
  return {
    nama: ta.nama,
    semester: ta.semester,
    label: `T.A. ${ta.nama} • Semester ${labelSemester(ta.semester)}`,
    tanggalMulai: mulai,
    tanggalSelesai: selesai,
    pekanKe: hitungPekanKe(tanggalHariIni(sekarang), mulai, selesai),
  };
}

/** Data tanpa login untuk halaman Login (tidak memuat data pribadi). */
export async function ringkasanPublik() {
  const [jumlahSiswaAktif, tahunAjaran] = await Promise.all([repo.hitungMuridAktif(), ambilTahunAjaranAktif()]);
  return { jumlahSiswaAktif, tahunAjaran: tahunAjaran ? { label: tahunAjaran.label } : null };
}

export async function daftarNotifikasi(idAkun: number, opsi: { belumDibaca: boolean; limit: number }) {
  const [data, jumlahBelumDibaca] = await Promise.all([
    repo.daftarNotifikasi(idAkun, opsi),
    repo.hitungNotifikasiBelumDibaca(idAkun),
  ]);
  return { data, jumlahBelumDibaca };
}

export async function tandaiDibaca(idAkun: number, idNotifikasi: number) {
  const jumlah = await repo.tandaiNotifikasiDibaca(idAkun, idNotifikasi);
  if (jumlah === 0) throw new AppError(404, "Notifikasi tidak ditemukan.");
}

export async function tandaiSemuaDibaca(idAkun: number) {
  return { jumlah: await repo.tandaiSemuaNotifikasiDibaca(idAkun) };
}
