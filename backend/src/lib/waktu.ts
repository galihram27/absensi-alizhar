import type { Hari } from "@prisma/client";

/** Semua logika tanggal memakai zona waktu sekolah. */
export const ZONA_WAKTU = "Asia/Jakarta";

const HARI_DARI_INDEKS: (Hari | null)[] = [null, "SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"];

/** Tanggal hari ini di Asia/Jakarta, format "YYYY-MM-DD". */
export function tanggalHariIni(sekarang: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_WAKTU }).format(sekarang);
}

/** Jam sekarang di Asia/Jakarta, format "HH:mm". */
export function jamSekarang(sekarang: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_WAKTU,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(sekarang);
}

/** Tambah/kurangi hari pada tanggal "YYYY-MM-DD". */
export function tambahHari(tanggal: string, jumlah: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d.toISOString().slice(0, 10);
}

/** Enum Hari untuk tanggal "YYYY-MM-DD"; null untuk hari Minggu. */
export function hariDariTanggal(tanggal: string): Hari | null {
  return HARI_DARI_INDEKS[new Date(`${tanggal}T00:00:00Z`).getUTCDay()] ?? null;
}

/** Nilai untuk kolom @db.Date. */
export function keTanggalDb(tanggal: string): Date {
  return new Date(`${tanggal}T00:00:00Z`);
}

/** Nilai untuk kolom @db.Time dari "HH:mm". */
export function keJamDb(jam: string): Date {
  return new Date(`1970-01-01T${jam}:00Z`);
}

/** Titik waktu (timestamptz) dari tanggal + jam lokal Jakarta. */
export function keWaktuJakarta(tanggal: string, jam: string): Date {
  return new Date(`${tanggal}T${jam}:00+07:00`);
}
