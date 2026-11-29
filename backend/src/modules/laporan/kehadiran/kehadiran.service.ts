import { AppError } from "../../../lib/AppError.js";
import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { persenHadir } from "../../../lib/statusKehadiran.js";
import { keteranganPeriode, namaFileLaporan, namaFilterKelas, potongHalaman } from "../laporan.bersama.js";
import type { FilterData } from "../laporan.schema.js";
import * as repo from "./kehadiran.repository.js";

// TODO(desain): ambang resmi badge merah "Terlambat" (PLAN.md Pertanyaan Terbuka #11).
export const AMBANG_TERLAMBAT_TINGGI = 5;

export type RekapRombel = {
  idKelas: number;
  namaKelas: string;
  tingkat: number;
  jumlahSiswa: number;
  hadir: number;
  izin: number;
  sakit: number;
  alfa: number;
  /** Jumlah hari-murid yang tercatat (pembagi persentase). */
  tercatat: number;
  persenHadir: number | null;
  terlambat: number;
  terlambatTinggi: boolean;
};

async function semuaRekap(filter: FilterData): Promise<RekapRombel[]> {
  const baris = await repo.rekapPerRombel(filter);
  return baris.map((b) => {
    const terlambat = Number(b.terlambat);
    return {
      idKelas: b.id_kelas,
      namaKelas: b.nama_kelas,
      tingkat: b.tingkat,
      jumlahSiswa: Number(b.jumlah_siswa),
      hadir: Number(b.hadir),
      izin: Number(b.izin),
      sakit: Number(b.sakit),
      alfa: Number(b.alfa),
      tercatat: Number(b.total),
      persenHadir: persenHadir(Number(b.hadir), Number(b.total)),
      terlambat,
      terlambatTinggi: terlambat >= AMBANG_TERLAMBAT_TINGGI,
    };
  });
}

export async function daftar(filter: FilterData, page: number, limit: number) {
  return potongHalaman(await semuaRekap(filter), page, limit);
}

function teksPersen(persen: number | null): string {
  return persen === null ? "-" : `${persen.toLocaleString("id-ID")}%`;
}

export async function ekspor(filter: FilterData, format: FormatEkspor) {
  const rekap = await semuaRekap(filter);
  return buatBerkasLaporan({
    format,
    judul: "Rekapitulasi Kehadiran Per Rombel",
    keterangan: keteranganPeriode(filter, await namaFilterKelas(filter)),
    namaSheet: "Rekap Kehadiran",
    namaFileDasar: namaFileLaporan("Kehadiran", filter),
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Kelas", kunci: "kelas", lebar: 10 },
      { judul: "Jumlah Siswa", kunci: "jumlahSiswa", lebar: 12, rataKanan: true },
      { judul: "Hadir (%)", kunci: "persen", lebar: 11, rataKanan: true },
      { judul: "Hadir", kunci: "hadir", lebar: 9, rataKanan: true },
      { judul: "Izin", kunci: "izin", lebar: 8, rataKanan: true },
      { judul: "Sakit", kunci: "sakit", lebar: 8, rataKanan: true },
      { judul: "Alfa", kunci: "alfa", lebar: 8, rataKanan: true },
      { judul: "Terlambat", kunci: "terlambat", lebar: 10, rataKanan: true },
    ],
    baris: rekap.map((r, i) => ({
      no: i + 1,
      kelas: r.namaKelas,
      jumlahSiswa: r.jumlahSiswa,
      persen: teksPersen(r.persenHadir),
      hadir: r.hadir,
      izin: r.izin,
      sakit: r.sakit,
      alfa: r.alfa,
      terlambat: r.terlambat,
    })),
  });
}

/** "Unduh Rincian": rekap per murid dalam satu rombel. */
export async function eksporRincian(idKelas: number, filter: FilterData, format: FormatEkspor) {
  const kelas = await repo.cariKelas(idKelas);
  if (!kelas) throw new AppError(404, "Kelas tidak ditemukan.");
  const murid = await repo.rincianRombel(idKelas, filter.dari, filter.sampai);

  return buatBerkasLaporan({
    format,
    judul: `Rincian Kehadiran Kelas ${kelas.namaKelas}`,
    keterangan: keteranganPeriode(filter, `Kelas ${kelas.namaKelas}`),
    namaSheet: `Rincian ${kelas.namaKelas}`,
    namaFileDasar: `Rincian-Kehadiran-${kelas.namaKelas}-${filter.dari}_${filter.sampai}`,
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "NIS", kunci: "nis", lebar: 12 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 30 },
      { judul: "Hadir", kunci: "hadir", lebar: 8, rataKanan: true },
      { judul: "Izin", kunci: "izin", lebar: 8, rataKanan: true },
      { judul: "Sakit", kunci: "sakit", lebar: 8, rataKanan: true },
      { judul: "Alfa", kunci: "alfa", lebar: 8, rataKanan: true },
      { judul: "Terlambat", kunci: "terlambat", lebar: 10, rataKanan: true },
      { judul: "Hadir (%)", kunci: "persen", lebar: 10, rataKanan: true },
      { judul: "Status", kunci: "status", lebar: 10 },
    ],
    baris: murid.map((m, i) => ({
      no: i + 1,
      nis: m.nis,
      nama: m.nama,
      hadir: Number(m.hadir),
      izin: Number(m.izin),
      sakit: Number(m.sakit),
      alfa: Number(m.alfa),
      terlambat: Number(m.terlambat),
      persen: teksPersen(persenHadir(Number(m.hadir), Number(m.total))),
      status: m.aktif ? "Aktif" : "Nonaktif",
    })),
  });
}
