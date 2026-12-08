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

const NAMA_BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-11-16" (atau Date dari kolom @db.Date) → "16 Nov 2026". */
export function formatTanggalIndonesia(tanggal: string | Date): string {
  const teks = typeof tanggal === "string" ? tanggal : tanggal.toISOString().slice(0, 10);
  const [tahun, bulan, hari] = teks.split("-");
  return `${hari} ${NAMA_BULAN_PENDEK[Number(bulan) - 1]} ${tahun}`;
}

/** Titik waktu (timestamptz) → "16 Nov 2026 07:15" menurut jam Jakarta. */
export function formatWaktuJakarta(waktu: Date): string {
  return `${formatTanggalIndonesia(tanggalHariIni(waktu))} ${jamSekarang(waktu)}`;
}

/** Nilai kolom @db.Time → "07:15". */
export function jamDariKolomTime(jam: Date): string {
  return jam.toISOString().slice(11, 16);
}

/** Tanggal hari Senin pada pekan (Senin–Minggu) yang memuat `tanggal`. */
export function seninPekanItu(tanggal: string): string {
  const indeksHari = new Date(`${tanggal}T00:00:00Z`).getUTCDay(); // 0 = Minggu, 1 = Senin, …
  const jarakDariSenin = (indeksHari + 6) % 7;
  return tambahHari(tanggal, -jarakDariSenin);
}

/** Tanggal untuk `hari` pada pekan yang dimulai `senin`, mis. (2026-11-16, "RABU") → "2026-11-18". */
export function tanggalPadaPekan(senin: string, hari: Hari): string {
  const urutan = HARI_DARI_INDEKS.indexOf(hari); // SENIN = 1
  return tambahHari(senin, urutan - 1);
}

/** "2026-11" → { dari: "2026-11-01", sampai: "2026-11-30" }. */
export function rentangBulan(bulan: string): { dari: string; sampai: string } {
  const [tahun, nomorBulan] = bulan.split("-").map(Number);
  const hariTerakhir = new Date(Date.UTC(tahun!, nomorBulan!, 0)).getUTCDate(); // hari ke-0 bulan berikutnya
  return { dari: `${bulan}-01`, sampai: `${bulan}-${String(hariTerakhir).padStart(2, "0")}` };
}
