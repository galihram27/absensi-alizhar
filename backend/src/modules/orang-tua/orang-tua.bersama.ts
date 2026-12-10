import { DURASI_PEMBINAAN_MENIT, HARI_SEKOLAH, hariJadwal } from "../../lib/jamPelajaran.js";
import type { ambilAnakMilikOrangTua } from "../../lib/kepemilikan.js";
import {
  duaJalurSinkron,
  hadirDiKelas,
  persenHadir,
  statusHarianOrangTua,
  statusPembinaan,
  statusSesiOrangTua,
  type StatusKehadiranOrangTua,
} from "../../lib/statusKehadiran.js";
import { hariDariTanggal, jamDariKolomTime, keTanggalDb, keWaktuJakarta, rentangBulan } from "../../lib/waktu.js";
import * as repo from "./orang-tua.repository.js";

// Perhitungan yang dipakai beberapa halaman Orang Tua (dashboard, kehadiran, riwayat).

type Anak = Awaited<ReturnType<typeof ambilAnakMilikOrangTua>>;
export type JadwalSesi = Awaited<ReturnType<typeof repo.jadwalKelasPadaHari>>[number];
export type RecordPresensi = Awaited<ReturnType<typeof repo.presensiPelajaran>>[number];
export type RecordTerlambat = Awaited<ReturnType<typeof repo.keterlambatan>>[number];

/** Kolom @db.Date → "YYYY-MM-DD". */
export function tanggalTeks(tanggal: Date): string {
  return tanggal.toISOString().slice(0, 10);
}

/** Data kartu murid (nama, kelas, NIS, wali kelas). */
export function profilAnak(anak: Anak) {
  return {
    id: anak.id,
    nis: anak.nis,
    nama: anak.nama,
    kelas: anak.kelas.namaKelas,
    waliKelas: anak.kelas.waliKelas?.nama ?? null,
    aktif: anak.aktif,
  };
}

const LABEL_RINGKASAN: Record<StatusKehadiranOrangTua, string> = {
  HADIR: "Hadir",
  HADIR_TERLAMBAT: "Hadir Terlambat",
  IZIN: "Izin",
  SAKIT: "Sakit",
  ALFA: "Tidak Hadir",
  MENUNGGU: "Menunggu",
};

type SesiRingkas = { jamKeMulai: number; jamKeSelesai: number; status: StatusKehadiranOrangTua };

/**
 * Kolom "Ringkasan Jam": jam pelajaran berurutan dengan status sama digabung,
 * mis. "Jam 1–2 Hadir Terlambat, Jam 3–8 Hadir".
 */
export function ringkasanJam(sesi: SesiRingkas[]): string {
  if (sesi.length === 0) return "Belum ada presensi";
  const kelompok: SesiRingkas[] = [];
  for (const s of sesi) {
    const terakhir = kelompok[kelompok.length - 1];
    if (terakhir && terakhir.status === s.status) {
      terakhir.jamKeSelesai = s.jamKeSelesai;
    } else {
      kelompok.push({ ...s });
    }
  }
  return kelompok.map((k) => `Jam ${k.jamKeMulai}–${k.jamKeSelesai} ${LABEL_RINGKASAN[k.status]}`).join(", ");
}

/** Gabungan jadwal rombel hari itu & jadwal dari record (bila jadwal sudah berubah sejak presensi dicatat). */
export function gabungSesi(jadwal: JadwalSesi[], record: RecordPresensi[]): JadwalSesi[] {
  const perId = new Map(jadwal.map((j) => [j.id, j]));
  for (const r of record) perId.set(r.jadwal.id, r.jadwal);
  return [...perId.values()].sort((a, b) => a.jamKeMulai - b.jamKeMulai);
}

/** Presensi satu hari: per jam pelajaran + log gerbang (dipakai Dashboard, Kehadiran, dan rincian Riwayat). */
export async function presensiHarian(anak: Anak, tanggal: string, sekarang: Date) {
  const hari = hariJadwal(hariDariTanggal(tanggal));
  const hariSekolah = hari !== null && (HARI_SEKOLAH as readonly string[]).includes(hari);
  const tanggalDb = keTanggalDb(tanggal);

  const [jadwal, record, [terlambat]] = await Promise.all([
    hari && hariSekolah ? repo.jadwalKelasPadaHari(anak.kelas.id, hari) : Promise.resolve([]),
    repo.presensiPelajaran(anak.id, tanggalDb, tanggalDb),
    repo.keterlambatan(anak.id, tanggalDb, tanggalDb),
  ]);

  const jamTiba = terlambat ? jamDariKolomTime(terlambat.jamDatang) : null;
  const recordPerJadwal = new Map(record.map((r) => [r.jadwal.id, r]));

  const sesi = gabungSesi(jadwal, record).map((j) => {
    const r = recordPerJadwal.get(j.id);
    const mulai = jamDariKolomTime(j.jamMulai);
    return {
      idJadwal: j.id,
      jamKeMulai: j.jamKeMulai,
      jamKeSelesai: j.jamKeSelesai,
      mulai,
      selesai: jamDariKolomTime(j.jamSelesai),
      mapel: j.mapel.namaMapel,
      guru: j.guru.nama,
      status: statusSesiOrangTua(r?.status ?? null, mulai, jamTiba),
      waktuInput: r?.waktuSubmit.toISOString() ?? null,
      pencatat: r?.guruPencatat.nama ?? null,
      sudahDimulai: keWaktuJakarta(tanggal, mulai).getTime() <= sekarang.getTime(),
    };
  });

  const statusSemuaSesi = sesi.map((s) => s.status);
  return {
    tanggal,
    hariSekolah,
    statusHarian: statusHarianOrangTua(
      record.map((r) => r.status),
      terlambat !== undefined,
    ),
    ringkasanJam: ringkasanJam(sesi),
    jumlahSesi: sesi.length,
    jumlahTercatat: record.length,
    jumlahHadir: statusSemuaSesi.filter(hadirDiKelas).length,
    duaJalurSinkron: duaJalurSinkron(statusSemuaSesi, terlambat !== undefined),
    gerbang: terlambat
      ? {
          jamTiba: jamTiba!,
          guruPiket: terlambat.guruPiket.nama,
          statusPembinaan: statusPembinaan(terlambat.pembinaanMulai, terlambat.pembinaanDiselesaikanPada, DURASI_PEMBINAAN_MENIT, sekarang),
        }
      : null,
    sesi,
  };
}

/** Jam tiba di gerbang per tanggal ("YYYY-MM-DD" → "07:12"). */
export function jamTibaPerTanggal(terlambat: RecordTerlambat[]): Map<string, string> {
  return new Map(terlambat.map((t) => [tanggalTeks(t.tanggal), jamDariKolomTime(t.jamDatang)]));
}

/** Record presensi dikelompokkan per tanggal; urutan record (tanggal terbaru dulu) dipertahankan. */
export function kelompokkanPerTanggal(record: RecordPresensi[]): Map<string, RecordPresensi[]> {
  const hasil = new Map<string, RecordPresensi[]>();
  for (const r of record) {
    const tanggal = tanggalTeks(r.tanggal);
    hasil.set(tanggal, [...(hasil.get(tanggal) ?? []), r]);
  }
  return hasil;
}

/**
 * Hari efektif (tanggal yang punya record presensi), terbaru dulu: status harian, jam tiba,
 * dan status tiap sesi yang sudah dicatat guru.
 */
export function hariEfektif(record: RecordPresensi[], terlambat: RecordTerlambat[]) {
  const jamTiba = jamTibaPerTanggal(terlambat);
  return [...kelompokkanPerTanggal(record).entries()].map(([tanggal, daftar]) => {
    const tiba = jamTiba.get(tanggal) ?? null;
    const sesi = daftar.map((r) => ({
      jamKeMulai: r.jadwal.jamKeMulai,
      jamKeSelesai: r.jadwal.jamKeSelesai,
      status: statusSesiOrangTua(r.status, jamDariKolomTime(r.jadwal.jamMulai), tiba),
    }));
    const status = statusHarianOrangTua(
      daftar.map((r) => r.status),
      tiba !== null,
    )!;
    return { tanggal, status, jamTiba: tiba, sesi };
  });
}

/** Jumlah sesi pelajaran berstatus Alfa (kolom "Alfa (jam)"). */
export function jumlahSesiAlfa(hari: { sesi: { status: StatusKehadiranOrangTua }[] }[]): number {
  return hari.reduce((jumlah, h) => jumlah + h.sesi.filter((s) => s.status === "ALFA").length, 0);
}

/** Rekap satu bulan: satu baris per hari efektif (hari yang punya record presensi) + ringkasan KPI. */
export async function rekapBulan(anak: Anak, bulan: string) {
  const { dari, sampai } = rentangBulan(bulan);
  const [record, terlambat] = await Promise.all([
    repo.presensiPelajaran(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    repo.keterlambatan(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
  ]);

  const hari = hariEfektif(record, terlambat).map((h) => ({
    tanggal: h.tanggal,
    status: h.status,
    jamTiba: h.jamTiba,
    ringkasanJam: ringkasanJam(h.sesi),
  }));

  return { hari, ringkasan: ringkasanHari(hari.map((h) => h.status)), jumlahTerlambat: terlambat.length };
}

/** KPI dari status harian. Persentase: Hadir (termasuk Hadir Terlambat) / hari efektif. */
export function ringkasanHari(status: StatusKehadiranOrangTua[]) {
  const hitung = (s: StatusKehadiranOrangTua) => status.filter((x) => x === s).length;
  const hadir = hitung("HADIR");
  const hadirTerlambat = hitung("HADIR_TERLAMBAT");
  return {
    hariEfektif: status.length,
    hadir,
    hadirTerlambat,
    izin: hitung("IZIN"),
    sakit: hitung("SAKIT"),
    alfa: hitung("ALFA"),
    persenHadir: persenHadir(hadir + hadirTerlambat, status.length),
  };
}
