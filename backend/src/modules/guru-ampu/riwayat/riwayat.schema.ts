import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";

const tanggal = (label: string) =>
  z.string({ error: `${label} wajib diisi.` }).regex(/^\d{4}-\d{2}-\d{2}$/, `${label} harus berformat YYYY-MM-DD.`);

const MAKS_HARI_PERIODE = 366;

const fieldFilter = {
  dari: tanggal("Tanggal mulai"),
  sampai: tanggal("Tanggal selesai"),
  idKelas: z.coerce.number({ error: "ID kelas tidak valid." }).int().positive("ID kelas tidak valid.").optional(),
};

const formatEkspor = z.enum(["pdf", "xlsx"], { error: "Format harus pdf atau xlsx." });

function periodeValid(f: { dari: string; sampai: string }) {
  return f.dari <= f.sampai;
}

function periodeTidakTerlaluPanjang(f: { dari: string; sampai: string }) {
  const hari = (Date.parse(`${f.sampai}T00:00:00Z`) - Date.parse(`${f.dari}T00:00:00Z`)) / 86_400_000;
  return hari <= MAKS_HARI_PERIODE;
}

export const filterRiwayatQuery = z
  .object({ ...fieldFilter, ...fieldPaginasi, limit: z.coerce.number().int().min(1).max(100).default(10) })
  .refine(periodeValid, { message: "Tanggal mulai tidak boleh setelah tanggal selesai.", path: ["dari"] })
  .refine(periodeTidakTerlaluPanjang, { message: "Rentang tanggal maksimal 1 tahun.", path: ["sampai"] });

export const eksporRiwayatQuery = z
  .object({ ...fieldFilter, format: formatEkspor })
  .refine(periodeValid, { message: "Tanggal mulai tidak boleh setelah tanggal selesai.", path: ["dari"] })
  .refine(periodeTidakTerlaluPanjang, { message: "Rentang tanggal maksimal 1 tahun.", path: ["sampai"] });

export const sesiParams = z.object({
  idJadwal: z.coerce.number({ error: "ID jadwal tidak valid." }).int().positive("ID jadwal tidak valid."),
  tanggal: tanggal("Tanggal"),
});

export const eksporSesiQuery = z.object({ format: formatEkspor });

export type FilterRiwayat = z.infer<typeof filterRiwayatQuery>;
export type EksporRiwayat = z.infer<typeof eksporRiwayatQuery>;
export type SesiParams = z.infer<typeof sesiParams>;
export type EksporSesi = z.infer<typeof eksporSesiQuery>;

/** Bagian filter yang dipakai repository (tanpa paginasi/format). */
export type FilterSesi = Pick<FilterRiwayat, "dari" | "sampai" | "idKelas">;
