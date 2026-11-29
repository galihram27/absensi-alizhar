import { z } from "zod";
import { fieldPaginasi } from "../../lib/paginasi.js";

const tanggal = (label: string) =>
  z.string({ error: `${label} wajib diisi.` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} harus berformat YYYY-MM-DD.`);

const MAKS_HARI_PERIODE = 366;

/** Filter bersama semua jenis laporan: periode + kelas (tingkat ATAU rombel) + pencarian. */
const fieldFilter = {
  dari: tanggal("Tanggal mulai"),
  sampai: tanggal("Tanggal selesai"),
  tingkat: z.coerce.number().int().min(7).max(9).optional(),
  idKelas: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional().default(""),
};

function periodeValid(f: { dari: string; sampai: string }) {
  return f.dari <= f.sampai;
}

function periodeTidakTerlaluPanjang(f: { dari: string; sampai: string }) {
  const hari = (Date.parse(`${f.sampai}T00:00:00Z`) - Date.parse(`${f.dari}T00:00:00Z`)) / 86_400_000;
  return hari <= MAKS_HARI_PERIODE;
}

export const filterLaporanQuery = z
  .object({ ...fieldFilter, ...fieldPaginasi, limit: z.coerce.number().int().min(1).max(100).default(10) })
  .refine(periodeValid, { message: "Tanggal mulai tidak boleh setelah tanggal selesai.", path: ["dari"] })
  .refine(periodeTidakTerlaluPanjang, { message: "Rentang tanggal maksimal 1 tahun.", path: ["sampai"] });

export const eksporLaporanQuery = z
  .object({ ...fieldFilter, format: z.enum(["pdf", "xlsx"], { error: "Format harus pdf atau xlsx." }) })
  .refine(periodeValid, { message: "Tanggal mulai tidak boleh setelah tanggal selesai.", path: ["dari"] })
  .refine(periodeTidakTerlaluPanjang, { message: "Rentang tanggal maksimal 1 tahun.", path: ["sampai"] });

export const idKelasParams = z.object({
  idKelas: z.coerce.number({ error: "ID kelas tidak valid." }).int().positive("ID kelas tidak valid."),
});

export type FilterLaporan = z.infer<typeof filterLaporanQuery>;
export type EksporLaporan = z.infer<typeof eksporLaporanQuery>;
export type IdKelasParams = z.infer<typeof idKelasParams>;

/** Bagian filter yang dipakai repository (tanpa paginasi/format). */
export type FilterData = Pick<FilterLaporan, "dari" | "sampai" | "tingkat" | "idKelas" | "search">;
