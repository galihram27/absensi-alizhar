import type { Hari } from "@prisma/client";

// Aturan waktu sekolah. TODO(desain): konfirmasi jadwal bel resmi sekolah (Pertanyaan Terbuka di PLAN.md).
// Mockup Orang Tua: Jam ke-1 07:15–07:55 (40 menit per jam pelajaran).

/** Hari sekolah: 5 hari, Senin–Jumat (dikonfirmasi sekolah; PLAN.md Pertanyaan Terbuka #12). */
export const HARI_SEKOLAH = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"] as const;

/** Batas masuk gerbang; datang setelah jam ini dicatat terlambat oleh Guru Piket. */
export const BATAS_MASUK = "07:00";

/** Durasi pembinaan baca buku perpustakaan untuk siswa terlambat (menit). */
export const DURASI_PEMBINAAN_MENIT = 20;

/** Absensi pelajaran bisa dibuka guru mulai sekian menit sebelum sesi dimulai. */
export const MENIT_BUKA_ABSENSI_SEBELUM_SESI = 10;

/** Ambang akumulasi keterlambatan per bulan untuk tindak lanjut. */
export const AMBANG_ARAHAN_BK = 3;
export const AMBANG_PANGGILAN_ORTU = 4;

/** Jadwal bel jam pelajaran (Senin–Jumat). */
export const JAM_PELAJARAN = [
  { ke: 1, mulai: "07:15", selesai: "07:55" },
  { ke: 2, mulai: "07:55", selesai: "08:35" },
  { ke: 3, mulai: "08:35", selesai: "09:15" },
  // istirahat 09:15–09:35
  { ke: 4, mulai: "09:35", selesai: "10:15" },
  { ke: 5, mulai: "10:15", selesai: "10:55" },
  { ke: 6, mulai: "10:55", selesai: "11:35" },
  // istirahat & salat zuhur 11:35–12:30
  { ke: 7, mulai: "12:30", selesai: "13:10" },
  { ke: 8, mulai: "13:10", selesai: "13:50" },
] as const;

/** Waktu mulai/selesai untuk rentang jam ke-a s.d. ke-b. */
export function rentangJam(jamKeMulai: number, jamKeSelesai: number): { mulai: string; selesai: string } {
  const awal = JAM_PELAJARAN.find((j) => j.ke === jamKeMulai);
  const akhir = JAM_PELAJARAN.find((j) => j.ke === jamKeSelesai);
  if (!awal || !akhir || jamKeSelesai < jamKeMulai) {
    throw new Error(`Rentang jam pelajaran tidak valid: ${jamKeMulai}–${jamKeSelesai}`);
  }
  return { mulai: awal.mulai, selesai: akhir.selesai };
}

// ── Pengajuan izin (PLAN.md Fase 14) ──

/** Tanggal mulai izin paling jauh sekian hari ke belakang dari hari ini. */
export const MAKS_HARI_MUNDUR_IZIN = 7;

/** Izin sakit lebih dari sekian hari wajib melampirkan surat keterangan. */
export const MAKS_HARI_SAKIT_TANPA_LAMPIRAN = 2;

/** Panjang periode satu pengajuan. TODO(desain): batas resmi belum ditentukan sekolah. */
export const MAKS_HARI_PERIODE_IZIN = 30;

// ── Mode demo (PLAN.md Fase 15 butir 8) ──
// Hanya untuk server uji coba/kuesioner: MODE_DEMO=true di .env. Bawaan mati, sehingga lokal & versi
// sekolah tetap memakai aturan asli. Saat aktif: guru piket boleh mencatat kapan saja, guru ampu boleh
// mengisi absensi sebelum sesi dimulai, dan Sabtu/Minggu memakai jadwal hari Jumat.

/** Dibaca setiap kali dipanggil (bukan disimpan saat start) agar test bisa menyalakan/mematikannya. */
export function modeDemoAktif(): boolean {
  return process.env.MODE_DEMO === "true";
}

/**
 * Hari jadwal pelajaran yang berlaku untuk suatu hari kalender (null = Minggu).
 * Aturan asli: hari itu sendiri. Mode demo: Sabtu & Minggu memakai jadwal Jumat agar demo tetap bisa dicoba.
 */
export function hariJadwal(hariKalender: Hari | null): Hari | null {
  const akhirPekan = hariKalender === null || hariKalender === "SABTU";
  if (akhirPekan && modeDemoAktif()) return "JUMAT";
  return hariKalender;
}
