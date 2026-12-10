import { AppError } from "../../../lib/AppError.js";
import { BATAS_MASUK, DURASI_PEMBINAAN_MENIT, HARI_SEKOLAH, hariJadwal } from "../../../lib/jamPelajaran.js";
import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { statusHarianOrangTua, statusSesiOrangTua, type StatusKehadiranOrangTua } from "../../../lib/statusKehadiran.js";
import { hariDariTanggal, jamDariKolomTime, keTanggalDb, rentangBulan, seninPekanItu, tambahHari, tanggalHariIni } from "../../../lib/waktu.js";
import { ambilTahunAjaranAktif, hitungPekanKe } from "../../umum/umum.service.js";
import {
  gabungSesi,
  hariEfektif,
  jamTibaPerTanggal,
  jumlahSesiAlfa,
  kelompokkanPerTanggal,
  presensiHarian,
  profilAnak,
  ringkasanHari,
  type JadwalSesi,
} from "../orang-tua.bersama.js";
import * as repo from "../orang-tua.repository.js";

type Anak = Awaited<ReturnType<typeof ambilAnakMilikOrangTua>>;
type Periode = "MINGGU" | "BULAN";

/** Halaman Kehadiran (tampilan lama): presensi per jam pelajaran + log gerbang pada satu tanggal (bawaan hari ini). */
export async function ambil(idAkun: number, idMurid: number, tanggal: string | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const hari = await presensiHarian(anak, tanggal ?? tanggalHariIni(sekarang), sekarang);
  return {
    murid: profilAnak(anak),
    batasMasuk: BATAS_MASUK,
    durasiPembinaanMenit: DURASI_PEMBINAAN_MENIT,
    ...hari,
  };
}

/** Semua tanggal dari `dari` sampai `sampai` (inklusif). */
function daftarTanggal(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  for (let t = dari; t <= sampai; t = tambahHari(t, 1)) hasil.push(t);
  return hasil;
}

/** Hari jadwal untuk tanggal itu bila termasuk hari sekolah (Senin–Jumat; mode demo: akhir pekan ikut Jumat). */
function hariSekolahUntuk(tanggal: string) {
  const hari = hariJadwal(hariDariTanggal(tanggal));
  if (hari === null || !(HARI_SEKOLAH as readonly string[]).includes(hari)) return null;
  return hari;
}

/**
 * Rentang tanggal tab "Minggu ini" (Senin–Jumat pekan berjalan) atau "Bulan ini" / bulan pilihan.
 * Pekan menampilkan hari yang belum berlangsung; bulan berhenti di hari ini.
 */
function rentangPeriode(periode: Periode, bulan: string | undefined, hariIni: string) {
  if (periode === "MINGGU") {
    const senin = seninPekanItu(hariIni);
    return { dari: senin, sampai: tambahHari(senin, 4) };
  }
  const { dari, sampai } = rentangBulan(bulan ?? hariIni.slice(0, 7));
  return { dari, sampai: sampai < hariIni ? sampai : hariIni };
}

/**
 * Tabel "Kehadiran": satu baris per hari sekolah, satu kolom per blok jam pelajaran.
 * Status sesi null = hari itu belum berlangsung; MENUNGGU = sudah berlangsung tetapi guru belum mengabsen.
 */
export async function harian(idAkun: number, idMurid: number, periode: Periode, bulan: string | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const hariIni = tanggalHariIni(sekarang);
  const { dari, sampai } = rentangPeriode(periode, bulan, hariIni);
  if (dari > hariIni) throw new AppError(400, "Bulan yang dipilih belum berjalan.");

  const [jadwal, record, terlambat, tahunAjaran] = await Promise.all([
    repo.jadwalKelas(anak.kelas.id),
    repo.presensiPelajaran(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    repo.keterlambatan(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    ambilTahunAjaranAktif(sekarang),
  ]);

  const recordPerTanggal = kelompokkanPerTanggal(record);
  const jamTiba = jamTibaPerTanggal(terlambat);

  const hari = daftarTanggal(dari, sampai).flatMap((tanggal) => {
    const hariJadwalnya = hariSekolahUntuk(tanggal);
    const daftarRecord = recordPerTanggal.get(tanggal) ?? [];
    // Pekan: semua hari Senin–Jumat tampil. Bulan: hanya hari yang punya presensi, ditambah hari ini.
    const tampil = periode === "MINGGU" || daftarRecord.length > 0 || tanggal === hariIni;
    if (!hariJadwalnya || !tampil) return [];

    const berlangsung = tanggal <= hariIni;
    const tiba = jamTiba.get(tanggal) ?? null;
    const jadwalHariItu: JadwalSesi[] = jadwal.filter((j) => j.hari === hariJadwalnya);
    const recordPerJadwal = new Map(daftarRecord.map((r) => [r.jadwal.id, r]));
    const sesi = gabungSesi(jadwalHariItu, daftarRecord).map((j) => {
      const r = recordPerJadwal.get(j.id);
      const status: StatusKehadiranOrangTua | null = berlangsung ? statusSesiOrangTua(r?.status ?? null, jamDariKolomTime(j.jamMulai), tiba) : null;
      return { jamKeMulai: j.jamKeMulai, jamKeSelesai: j.jamKeSelesai, status };
    });

    return [
      {
        tanggal,
        berlangsung,
        status: statusHarianOrangTua(
          daftarRecord.map((r) => r.status),
          tiba !== null,
        ),
        jamTiba: tiba,
        sesi,
      },
    ];
  });

  const efektif = hariEfektif(record, terlambat);
  return {
    periode,
    dari,
    sampai,
    pekanKe: tahunAjaran ? hitungPekanKe(dari, tahunAjaran.tanggalMulai, tahunAjaran.tanggalSelesai) : null,
    kolomJam: kolomJam(hari.flatMap((h) => h.sesi)),
    hari,
    ringkasan: { ...ringkasanHari(efektif.map((h) => h.status)), terlambat: terlambat.length, alfaSesi: jumlahSesiAlfa(efektif) },
  };
}

/** Blok jam pelajaran unik dari semua hari (mis. 1–2, 3–4, 5–6, 7–8), urut jam ke-. */
function kolomJam(sesi: { jamKeMulai: number; jamKeSelesai: number }[]) {
  const perKunci = new Map(sesi.map((s) => [`${s.jamKeMulai}-${s.jamKeSelesai}`, { jamKeMulai: s.jamKeMulai, jamKeSelesai: s.jamKeSelesai }]));
  return [...perKunci.values()].sort((a, b) => a.jamKeMulai - b.jamKeMulai);
}

/** Tab "Semester": rekap per bulan dari awal semester aktif sampai hari ini, bulan terbaru dulu. */
export async function semester(idAkun: number, idMurid: number, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const tahunAjaran = await ambilTahunAjaranAktif(sekarang);
  if (!tahunAjaran) throw new AppError(404, "Tahun ajaran aktif belum diatur.");

  const hariIni = tanggalHariIni(sekarang);
  const dari = tahunAjaran.tanggalMulai;
  const sampai = tahunAjaran.tanggalSelesai < hariIni ? tahunAjaran.tanggalSelesai : hariIni;
  if (dari > hariIni) throw new AppError(400, "Semester aktif belum dimulai.");

  const [record, terlambat] = await Promise.all([
    repo.presensiPelajaran(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
    repo.keterlambatan(anak.id, keTanggalDb(dari), keTanggalDb(sampai)),
  ]);
  const efektif = hariEfektif(record, terlambat);

  const bulan = daftarBulan(dari, sampai).map((b) => {
    const hariBulanIni = efektif.filter((h) => h.tanggal.startsWith(b));
    return {
      bulan: b,
      berjalan: b === hariIni.slice(0, 7),
      ...ringkasanHari(hariBulanIni.map((h) => h.status)),
      terlambat: terlambat.filter((t) => t.tanggal.toISOString().startsWith(b)).length,
      alfaSesi: jumlahSesiAlfa(hariBulanIni),
    };
  });

  return {
    semester: tahunAjaran.semester,
    namaTahunAjaran: tahunAjaran.nama,
    dari: tahunAjaran.tanggalMulai,
    sampai: tahunAjaran.tanggalSelesai,
    bulan,
    ringkasan: { ...ringkasanHari(efektif.map((h) => h.status)), terlambat: terlambat.length, alfaSesi: jumlahSesiAlfa(efektif) },
  };
}

/** Bulan "YYYY-MM" dari `dari` sampai `sampai`, terbaru dulu. */
function daftarBulan(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  for (let b = sampai.slice(0, 7); b >= dari.slice(0, 7); b = bulanSebelumnya(b)) hasil.push(b);
  return hasil;
}

function bulanSebelumnya(bulan: string): string {
  const [tahun, nomor] = bulan.split("-").map(Number);
  return new Date(Date.UTC(tahun!, nomor! - 2, 1)).toISOString().slice(0, 7);
}
