import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { DURASI_PEMBINAAN_MENIT } from "../../../lib/jamPelajaran.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { statusPembinaan, type StatusPembinaan } from "../../../lib/statusKehadiran.js";
import { formatTanggalIndonesia, jamDariKolomTime } from "../../../lib/waktu.js";
import { keteranganPeriode, namaFileLaporan, namaFilterKelas } from "../laporan.bersama.js";
import type { FilterData } from "../laporan.schema.js";
import * as repo from "./keterlambatan.repository.js";

const LABEL_PEMBINAAN: Record<StatusPembinaan, string> = {
  SEDANG: "Sedang Pembinaan",
  SELESAI_MANUAL: "Selesai (disubmit piket)",
  SELESAI_OTOMATIS: "Selesai (otomatis)",
};

type Baris = Awaited<ReturnType<typeof repo.daftar>>[number];

function keTampilan(b: Baris, sekarang: Date) {
  const status = statusPembinaan(b.pembinaanMulai, b.pembinaanDiselesaikanPada, DURASI_PEMBINAAN_MENIT, sekarang);
  return {
    id: b.id,
    tanggal: b.tanggal.toISOString().slice(0, 10),
    jamDatang: jamDariKolomTime(b.jamDatang),
    nis: b.murid.nis,
    nama: b.murid.nama,
    kelas: b.murid.kelas.namaKelas,
    guruPiket: b.guruPiket.nama,
    statusPembinaan: status,
    labelPembinaan: LABEL_PEMBINAAN[status],
    catatan: b.catatan,
  };
}

export async function daftar(filter: FilterData, page: number, limit: number, sekarang: Date = new Date()) {
  const [baris, total] = await Promise.all([repo.daftar(filter, keSkipTake(page, limit)), repo.hitung(filter)]);
  return { data: baris.map((b) => keTampilan(b, sekarang)), total, page, limit };
}

export async function ekspor(filter: FilterData, format: FormatEkspor) {
  const sekarang = new Date();
  const baris = (await repo.daftar(filter)).map((b) => keTampilan(b, sekarang));
  return buatBerkasLaporan({
    format,
    judul: "Laporan Keterlambatan Siswa",
    keterangan: keteranganPeriode(filter, await namaFilterKelas(filter)),
    namaSheet: "Keterlambatan",
    namaFileDasar: namaFileLaporan("Keterlambatan", filter),
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Tanggal", kunci: "tanggal", lebar: 12 },
      { judul: "Jam Tiba", kunci: "jamDatang", lebar: 9 },
      { judul: "NIS", kunci: "nis", lebar: 12 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 26 },
      { judul: "Kelas", kunci: "kelas", lebar: 7 },
      { judul: "Guru Piket", kunci: "guruPiket", lebar: 24 },
      { judul: "Pembinaan", kunci: "pembinaan", lebar: 20 },
      { judul: "Catatan", kunci: "catatan", lebar: 26 },
    ],
    baris: baris.map((b, i) => ({
      no: i + 1,
      tanggal: formatTanggalIndonesia(b.tanggal),
      jamDatang: `${b.jamDatang} WIB`,
      nis: b.nis,
      nama: b.nama,
      kelas: b.kelas,
      guruPiket: b.guruPiket,
      pembinaan: b.labelPembinaan,
      catatan: b.catatan ?? "-",
    })),
  });
}
