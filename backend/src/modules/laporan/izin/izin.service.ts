import type { JenisIzin, StatusPengajuan } from "@prisma/client";
import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { formatTanggalIndonesia, formatWaktuJakarta } from "../../../lib/waktu.js";
import { keteranganPeriode, namaFileLaporan, namaFilterKelas } from "../laporan.bersama.js";
import type { FilterData } from "../laporan.schema.js";
import * as repo from "./izin.repository.js";

const LABEL_JENIS: Record<JenisIzin, string> = { SAKIT: "Sakit", IZIN_KELUARGA: "Izin Keluarga", DISPENSASI: "Dispensasi" };
const LABEL_STATUS: Record<StatusPengajuan, string> = { MENUNGGU: "Menunggu Verifikasi", DISETUJUI: "Disetujui", DITOLAK: "Ditolak" };

type Baris = Awaited<ReturnType<typeof repo.daftar>>[number];

function keTampilan(b: Baris) {
  const verifikator = b.verifikator ? (b.verifikator.guru?.nama ?? b.verifikator.admin?.nama ?? b.verifikator.username) : null;
  return {
    id: b.id,
    diajukanPada: b.diajukanPada,
    jenis: b.jenis,
    labelJenis: LABEL_JENIS[b.jenis],
    tanggalMulai: b.tanggalMulai.toISOString().slice(0, 10),
    tanggalSelesai: b.tanggalSelesai.toISOString().slice(0, 10),
    alasan: b.alasan,
    status: b.status,
    labelStatus: LABEL_STATUS[b.status],
    nis: b.murid.nis,
    nama: b.murid.nama,
    kelas: b.murid.kelas.namaKelas,
    orangTua: b.orangTua.nama,
    verifikator,
    adaLampiran: b.lampiranNama !== null,
  };
}

export async function daftar(filter: FilterData, page: number, limit: number) {
  const [baris, total] = await Promise.all([repo.daftar(filter, keSkipTake(page, limit)), repo.hitung(filter)]);
  return { data: baris.map(keTampilan), total, page, limit };
}

function teksPeriodeIzin(mulai: string, selesai: string): string {
  return mulai === selesai ? formatTanggalIndonesia(mulai) : `${formatTanggalIndonesia(mulai)} – ${formatTanggalIndonesia(selesai)}`;
}

export async function ekspor(filter: FilterData, format: FormatEkspor) {
  const baris = (await repo.daftar(filter)).map(keTampilan);
  return buatBerkasLaporan({
    format,
    judul: "Laporan Pengajuan Izin & Sakit",
    keterangan: keteranganPeriode(filter, await namaFilterKelas(filter)),
    namaSheet: "Pengajuan Izin",
    namaFileDasar: namaFileLaporan("Pengajuan-Izin", filter),
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Diajukan", kunci: "diajukan", lebar: 16 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 24 },
      { judul: "Kelas", kunci: "kelas", lebar: 7 },
      { judul: "Jenis", kunci: "jenis", lebar: 13 },
      { judul: "Tanggal Izin", kunci: "periode", lebar: 24 },
      { judul: "Orang Tua", kunci: "orangTua", lebar: 22 },
      { judul: "Status", kunci: "status", lebar: 18 },
      { judul: "Diverifikasi Oleh", kunci: "verifikator", lebar: 22 },
    ],
    baris: baris.map((b, i) => ({
      no: i + 1,
      diajukan: formatWaktuJakarta(b.diajukanPada),
      nama: b.nama,
      kelas: b.kelas,
      jenis: b.labelJenis,
      periode: teksPeriodeIzin(b.tanggalMulai, b.tanggalSelesai),
      orangTua: b.orangTua,
      status: b.labelStatus,
      verifikator: b.verifikator ?? "-",
    })),
  });
}
