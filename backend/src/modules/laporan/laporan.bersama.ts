import type { Response } from "express";
import { formatTanggalIndonesia } from "../../lib/waktu.js";
import { cariNamaKelas } from "./laporan.repository.js";
import type { FilterData } from "./laporan.schema.js";

/** Kirim berkas PDF/Excel hasil ekspor sebagai unduhan. */
export function kirimBerkas(res: Response, berkas: { isi: Buffer; namaFile: string; tipeKonten: string }) {
  res.setHeader("Content-Type", berkas.tipeKonten);
  res.setHeader("Content-Disposition", `attachment; filename="${berkas.namaFile}"`);
  res.status(200).send(berkas.isi);
}

/** Paginasi sederhana untuk hasil agregasi yang jumlahnya kecil (mis. maks. 27 rombel). */
export function potongHalaman<T>(semua: T[], page: number, limit: number) {
  const awal = (page - 1) * limit;
  return { data: semua.slice(awal, awal + limit), total: semua.length, page, limit };
}

/** "Periode 01 Nov 2026 – 16 Nov 2026 • Kelas 8B" untuk keterangan berkas ekspor. */
export function keteranganPeriode(filter: FilterData, namaKelas: string): string {
  return `Periode ${formatTanggalIndonesia(filter.dari)} – ${formatTanggalIndonesia(filter.sampai)} • ${namaKelas}`;
}

/** "2026-11-01" → "Laporan-Kehadiran-2026-11-01_2026-11-16" */
export function namaFileLaporan(jenis: string, filter: FilterData): string {
  return `Laporan-${jenis}-${filter.dari}_${filter.sampai}`;
}

/** Teks filter kelas untuk keterangan berkas: "Kelas 8B", "Seluruh Kelas 7", atau "Seluruh Tingkat (VII–IX)". */
export async function namaFilterKelas(filter: Pick<FilterData, "tingkat" | "idKelas">): Promise<string> {
  if (filter.idKelas) {
    const namaKelas = await cariNamaKelas(filter.idKelas);
    return namaKelas ? `Kelas ${namaKelas}` : "Kelas tidak dikenal";
  }
  if (filter.tingkat) return `Seluruh Kelas ${filter.tingkat}`;
  return "Seluruh Tingkat (VII–IX)";
}
