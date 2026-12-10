import type { JenisIzin } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { DURASI_PEMBINAAN_MENIT } from "../../../lib/jamPelajaran.js";
import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { statusSesiOrangTua, type StatusHarian } from "../../../lib/statusKehadiran.js";
import { jamDariKolomTime, keTanggalDb, tambahHari, tanggalHariIni } from "../../../lib/waktu.js";
import { LABEL_JENIS_IZIN } from "../../umum/izin.service.js";
import {
  kelompokkanPerTanggal,
  presensiHarian,
  profilAnak,
  rekapBulan,
  tanggalTeks,
  type RecordPresensi,
  type RecordTerlambat,
} from "../orang-tua.bersama.js";
import * as repo from "../orang-tua.repository.js";
import type { RiwayatSesiQuery } from "./riwayat.schema.js";

/** Rentang terpanjang satu permintaan riwayat per sesi (±1 triwulan), agar query tetap ringan. */
const MAKS_HARI_RENTANG = 92;

/** Riwayat satu bulan (bawaan bulan berjalan). Filter status & pencarian dilakukan di browser (maks ±23 hari). */
export async function daftar(idAkun: number, idMurid: number, bulan: string | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const bulanDipilih = bulan ?? tanggalHariIni(sekarang).slice(0, 7);
  const rekap = await rekapBulan(anak, bulanDipilih);
  return { murid: profilAnak(anak), bulan: bulanDipilih, ringkasan: rekap.ringkasan, hari: rekap.hari };
}

/** Panel "Rincian Jam Pelajaran Harian" untuk satu tanggal. */
export async function rincian(idAkun: number, idMurid: number, tanggal: string, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  return presensiHarian(anak, tanggal, sekarang);
}

/** Status baris riwayat: status sesi orang tua, atau TERLAMBAT untuk catatan gerbang. */
export type StatusBarisRiwayat = StatusHarian | "HADIR_TERLAMBAT" | "TERLAMBAT";

export type BarisRiwayat = {
  kunci: string;
  tanggal: string;
  jenis: "SESI" | "GERBANG";
  /** null untuk catatan gerbang. */
  jamKeMulai: number | null;
  jamKeSelesai: number | null;
  mapel: string;
  guru: string | null;
  status: StatusBarisRiwayat;
  keterangan: string | null;
};

type Izin = Awaited<ReturnType<typeof repo.izinDisetujui>>[number];

/** "Izin Keluarga (disetujui)" bila tanggal itu tercakup pengajuan izin yang disetujui. */
function keteranganIzin(tanggal: string, daftarIzin: Izin[]): string | null {
  const izin = daftarIzin.find((i) => tanggalTeks(i.tanggalMulai) <= tanggal && tanggal <= tanggalTeks(i.tanggalSelesai));
  return izin ? `${labelJenis(izin.jenis)} (disetujui)` : null;
}

function labelJenis(jenis: JenisIzin): string {
  const label = LABEL_JENIS_IZIN[jenis];
  return label.charAt(0) + label.slice(1).toLowerCase();
}

/** Baris catatan gerbang: "Tiba 07:12 · pembinaan 20 menit". */
function barisGerbang(t: RecordTerlambat): BarisRiwayat {
  const tanggal = tanggalTeks(t.tanggal);
  const menitPembinaan = t.pembinaanDiselesaikanPada
    ? Math.min(DURASI_PEMBINAAN_MENIT, Math.round((t.pembinaanDiselesaikanPada.getTime() - t.pembinaanMulai.getTime()) / 60_000))
    : DURASI_PEMBINAAN_MENIT;
  return {
    kunci: `${tanggal}-gerbang`,
    tanggal,
    jenis: "GERBANG",
    jamKeMulai: null,
    jamKeSelesai: null,
    mapel: "Gerbang",
    guru: t.guruPiket.nama,
    status: "TERLAMBAT",
    keterangan: `Tiba ${jamDariKolomTime(t.jamDatang)} · pembinaan ${menitPembinaan} menit`,
  };
}

/**
 * Baris sesi satu hari. Bila semua sesi hari itu berstatus Izin (atau semua Sakit),
 * digabung menjadi satu baris "Semua pelajaran" agar izin seharian tidak memenuhi tabel.
 */
function barisSesiHari(tanggal: string, daftar: RecordPresensi[], jamTiba: string | null, daftarIzin: Izin[]): BarisRiwayat[] {
  const urut = [...daftar].sort((a, b) => a.jadwal.jamKeMulai - b.jadwal.jamKeMulai);
  const pertama = urut[0]!;
  const izinSeharian = urut.length > 1 && (pertama.status === "IZIN" || pertama.status === "SAKIT") && urut.every((r) => r.status === pertama.status);
  if (izinSeharian) {
    return [
      {
        kunci: `${tanggal}-seharian`,
        tanggal,
        jenis: "SESI",
        jamKeMulai: pertama.jadwal.jamKeMulai,
        jamKeSelesai: urut[urut.length - 1]!.jadwal.jamKeSelesai,
        mapel: "Semua pelajaran",
        guru: null,
        status: pertama.status,
        keterangan: keteranganIzin(tanggal, daftarIzin),
      },
    ];
  }

  return urut.map((r) => {
    const status = statusSesiOrangTua(r.status, jamDariKolomTime(r.jadwal.jamMulai), jamTiba);
    const izin = status === "IZIN" || status === "SAKIT" ? keteranganIzin(tanggal, daftarIzin) : null;
    return {
      kunci: `${tanggal}-${r.jadwal.id}`,
      tanggal,
      jenis: "SESI",
      jamKeMulai: r.jadwal.jamKeMulai,
      jamKeSelesai: r.jadwal.jamKeSelesai,
      mapel: r.jadwal.mapel.namaMapel,
      guru: r.jadwal.guru.nama,
      // Sesi belum diabsen tidak masuk riwayat (record selalu punya status), jadi MENUNGGU tidak mungkin muncul.
      status: status as StatusBarisRiwayat,
      keterangan: izin,
    };
  });
}

function cocokFilter(baris: BarisRiwayat, filter: RiwayatSesiQuery["status"]): boolean {
  if (!filter) return true;
  if (filter === "HADIR") return baris.status === "HADIR" || baris.status === "HADIR_TERLAMBAT";
  if (filter === "TERLAMBAT") return baris.status === "TERLAMBAT" || baris.status === "HADIR_TERLAMBAT";
  return baris.status === filter;
}

/**
 * Riwayat Presensi: satu baris per sesi pelajaran yang sudah dicatat guru, ditambah catatan terlambat di gerbang.
 * Terbaru dulu; di dalam satu hari catatan gerbang tampil sebelum jam pelajaran pertama.
 */
export async function daftarSesi(idAkun: number, idMurid: number, query: RiwayatSesiQuery, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const hariIni = tanggalHariIni(sekarang);
  const dari = query.dari ?? `${hariIni.slice(0, 7)}-01`;
  const sampai = query.sampai ?? hariIni;
  if (sampai < dari) throw new AppError(400, "Tanggal akhir tidak boleh sebelum tanggal awal.");
  if (tambahHari(dari, MAKS_HARI_RENTANG - 1) < sampai) throw new AppError(400, `Rentang tanggal paling panjang ${MAKS_HARI_RENTANG} hari.`);

  const [record, terlambat, daftarIzin] = await Promise.all([
    repo.presensiPelajaran(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    repo.keterlambatan(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    repo.izinDisetujui(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
  ]);

  const gerbangPerTanggal = new Map(terlambat.map((t) => [tanggalTeks(t.tanggal), t]));
  const recordPerTanggal = kelompokkanPerTanggal(record);
  const semuaTanggal = [...new Set([...recordPerTanggal.keys(), ...gerbangPerTanggal.keys()])].sort().reverse();

  const semuaBaris = semuaTanggal.flatMap((tanggal) => {
    const gerbang = gerbangPerTanggal.get(tanggal);
    const daftar = recordPerTanggal.get(tanggal) ?? [];
    const jamTiba = gerbang ? jamDariKolomTime(gerbang.jamDatang) : null;
    return [...(gerbang ? [barisGerbang(gerbang)] : []), ...(daftar.length > 0 ? barisSesiHari(tanggal, daftar, jamTiba, daftarIzin) : [])];
  });

  const tersaring = semuaBaris.filter((b) => cocokFilter(b, query.status));
  const awal = (query.page - 1) * query.limit;
  return { dari, sampai, data: tersaring.slice(awal, awal + query.limit), total: tersaring.length, page: query.page, limit: query.limit };
}
