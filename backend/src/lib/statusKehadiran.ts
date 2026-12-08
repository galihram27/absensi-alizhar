import { AMBANG_ARAHAN_BK, AMBANG_PANGGILAN_ORTU } from "./jamPelajaran.js";
import { tanggalHariIni } from "./waktu.js";

// Aturan status turunan kehadiran (PLAN.md §4). SATU-SATUNYA tempat aturan ini ditulis.
//
// Status harian murid pada satu tanggal diturunkan dari absensi_pelajaran hari itu dengan prioritas:
//   ada ALFA di sesi mana pun → ALFA; else ada SAKIT → SAKIT; else ada IZIN → IZIN; else HADIR.
// Murid tanpa satu pun record di tanggal itu tidak dihitung.
// Versi SQL (dipakai repository untuk agregasi): SQL_STATUS_HARIAN di bawah.

export type StatusHarian = "HADIR" | "IZIN" | "SAKIT" | "ALFA";

/** Ekspresi SQL agregat untuk status harian; dipakai di dalam GROUP BY murid + tanggal (alias tabel `ap`). */
export const SQL_STATUS_HARIAN = `CASE
  WHEN bool_or(ap.status = 'ALFA') THEN 'ALFA'
  WHEN bool_or(ap.status = 'SAKIT') THEN 'SAKIT'
  WHEN bool_or(ap.status = 'IZIN') THEN 'IZIN'
  ELSE 'HADIR' END`;

/** Versi JS dari aturan prioritas (untuk data yang sudah dimuat & untuk test). */
export function statusHarianDariSesi(statusSesi: StatusHarian[]): StatusHarian | null {
  if (statusSesi.length === 0) return null;
  if (statusSesi.includes("ALFA")) return "ALFA";
  if (statusSesi.includes("SAKIT")) return "SAKIT";
  if (statusSesi.includes("IZIN")) return "IZIN";
  return "HADIR";
}

/** Persentase kehadiran satu desimal; null bila belum ada data. */
export function persenHadir(hadir: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((hadir / total) * 1000) / 10;
}

export type StatusPersen = "OPTIMAL" | "PERLU_PERHATIAN" | "RENDAH" | "BELUM_ADA_DATA";

// TODO(desain): ambang resmi dari sekolah (PLAN.md Pertanyaan Terbuka #11).
export const AMBANG_OPTIMAL = 95;
export const AMBANG_PERLU_PERHATIAN = 90;

/** Badge status di kartu "Ringkasan Kehadiran Per Jenjang". */
export function statusPersenHadir(persen: number | null): StatusPersen {
  if (persen === null) return "BELUM_ADA_DATA";
  if (persen >= AMBANG_OPTIMAL) return "OPTIMAL";
  if (persen >= AMBANG_PERLU_PERHATIAN) return "PERLU_PERHATIAN";
  return "RENDAH";
}

// ── Pembinaan keterlambatan (PLAN.md §4 no. 4) ──

export type StatusPembinaan = "SEDANG" | "SELESAI_MANUAL" | "SELESAI_OTOMATIS";

/**
 * SEDANG  : belum diselesaikan piket dan belum lewat durasi pembinaan.
 * SELESAI_MANUAL  : tombol "Selesaikan" ditekan piket sebelum durasi habis ("Disubmit piket").
 * SELESAI_OTOMATIS: durasi pembinaan sudah lewat ("Otomatis").
 */
export function statusPembinaan(
  pembinaanMulai: Date,
  diselesaikanPada: Date | null,
  durasiMenit: number,
  sekarang: Date = new Date(),
): StatusPembinaan {
  const batasSelesai = pembinaanMulai.getTime() + durasiMenit * 60_000;
  if (diselesaikanPada && diselesaikanPada.getTime() < batasSelesai) return "SELESAI_MANUAL";
  if (sekarang.getTime() >= batasSelesai) return "SELESAI_OTOMATIS";
  return diselesaikanPada ? "SELESAI_MANUAL" : "SEDANG";
}

// ── Status sesi untuk guru (PLAN.md §4 no. 3) ──

export type StatusSesiGuru = "SELESAI" | "BELUM_DIABSEN" | "MENUNGGU";

/**
 * SELESAI       : sudah ada record absensi untuk jadwal + tanggal itu ("Presensi Selesai").
 * BELUM_DIABSEN : sesi sudah dimulai tetapi belum ada record.
 * MENUNGGU      : sesi belum dimulai ("Menunggu Jam Pelajaran").
 * `mulaiSesi` = titik waktu jam mulai sesi pada tanggalnya (lihat keWaktuJakarta).
 */
export function statusSesiGuru(sudahDiabsen: boolean, mulaiSesi: Date, sekarang: Date = new Date()): StatusSesiGuru {
  if (sudahDiabsen) return "SELESAI";
  if (sekarang.getTime() >= mulaiSesi.getTime()) return "BELUM_DIABSEN";
  return "MENUNGGU";
}

// ── Akses pengisian absensi pelajaran (PLAN.md Fase 11) ──

export type AksesAbsensi = "BELUM_DIBUKA" | "TERBUKA" | "TERKUNCI";

/**
 * BELUM_DIBUKA : lebih awal dari `menitBukaSebelum` menit sebelum sesi dimulai.
 * TERBUKA      : boleh diisi/diubah sampai pukul 23.59 di tanggal sesi.
 * TERKUNCI     : tanggal sesi sudah lewat → hanya bisa dilihat.
 * TODO(desain): batas ubah absensi belum final (Pertanyaan Terbuka #17).
 */
export function aksesAbsensi(tanggalSesi: string, mulaiSesi: Date, menitBukaSebelum: number, sekarang: Date = new Date()): AksesAbsensi {
  if (tanggalHariIni(sekarang) > tanggalSesi) return "TERKUNCI";
  const waktuBuka = mulaiSesi.getTime() - menitBukaSebelum * 60_000;
  if (sekarang.getTime() < waktuBuka) return "BELUM_DIBUKA";
  return "TERBUKA";
}

// ── Status untuk tampilan orang tua (PLAN.md §4 no. 1 & 2) ──

export type StatusKehadiranOrangTua = StatusHarian | "HADIR_TERLAMBAT" | "MENUNGGU";

/**
 * Status satu sesi pelajaran untuk orang tua.
 * MENUNGGU        : guru belum menyimpan presensi sesi ini.
 * HADIR_TERLAMBAT : tercatat Hadir, tetapi sesi sudah dimulai sebelum murid tiba di gerbang.
 * `mulaiSesi` & `jamTiba` berformat "HH:mm"; `jamTiba` null bila murid tidak tercatat terlambat.
 */
export function statusSesiOrangTua(
  statusTercatat: StatusHarian | null,
  mulaiSesi: string,
  jamTiba: string | null,
): StatusKehadiranOrangTua {
  if (statusTercatat === null) return "MENUNGGU";
  if (statusTercatat === "HADIR" && jamTiba !== null && mulaiSesi < jamTiba) return "HADIR_TERLAMBAT";
  return statusTercatat;
}

/**
 * Status harian untuk orang tua: aturan prioritas statusHarianDariSesi(),
 * lalu Hadir + tercatat terlambat di gerbang → Hadir Terlambat. null bila belum ada record.
 */
export function statusHarianOrangTua(statusSesi: StatusHarian[], tercatatTerlambat: boolean): StatusKehadiranOrangTua | null {
  const status = statusHarianDariSesi(statusSesi);
  if (status === "HADIR" && tercatatTerlambat) return "HADIR_TERLAMBAT";
  return status;
}

/** Sesi yang dihitung "hadir di kelas" pada kartu "Hadir di 3 dari 4 jam pelajaran". */
export function hadirDiKelas(status: StatusKehadiranOrangTua): boolean {
  return status === "HADIR" || status === "HADIR_TERLAMBAT";
}

/**
 * Kartu "Verifikasi Dua Jalur Absensi": jalur guru ampu (per jam pelajaran) dan jalur guru piket (gerbang)
 * dianggap tidak sinkron bila ada jam Alfa padahal murid terbukti ada di sekolah hari itu
 * (hadir di jam lain atau tercatat tiba di gerbang) — penanda kemungkinan bolos.
 */
export function duaJalurSinkron(statusSesi: StatusKehadiranOrangTua[], tercatatDiGerbang: boolean): boolean {
  const adaAlfa = statusSesi.includes("ALFA");
  const adaDiSekolah = tercatatDiGerbang || statusSesi.some(hadirDiKelas);
  return !(adaAlfa && adaDiSekolah);
}

// ── Tindak lanjut akumulasi keterlambatan (PLAN.md §4 no. 5) ──

export type TindakLanjut = "ARAHAN_BK" | "PANGGILAN_ORTU";

/** Akumulasi keterlambatan murid di bulan berjalan: ≥ 4 → panggilan orang tua, ≥ 3 → arahan BK. */
export function tindakLanjutKeterlambatan(akumulasiBulanIni: number): TindakLanjut | null {
  if (akumulasiBulanIni >= AMBANG_PANGGILAN_ORTU) return "PANGGILAN_ORTU";
  if (akumulasiBulanIni >= AMBANG_ARAHAN_BK) return "ARAHAN_BK";
  return null;
}
