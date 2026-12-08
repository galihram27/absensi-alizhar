import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";

const fieldFilter = {
  /** "YYYY-MM"; kosong = bulan berjalan. */
  bulan: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Bulan harus berformat YYYY-MM.")
    .optional(),
  idKelas: z.coerce.number({ error: "ID kelas tidak valid." }).int().positive("ID kelas tidak valid.").optional(),
  status: z.enum(["SEDANG", "SELESAI", "ARAHAN_BK", "PANGGILAN_ORTU"], { error: "Status tidak valid." }).optional(),
  search: z.string().trim().max(100).optional().default(""),
};

export const filterRiwayatQuery = z.object({ ...fieldFilter, ...fieldPaginasi, limit: z.coerce.number().int().min(1).max(100).default(10) });

export const eksporRiwayatQuery = z.object({ ...fieldFilter, format: z.enum(["pdf", "xlsx"], { error: "Format harus pdf atau xlsx." }) });

export type FilterRiwayat = z.infer<typeof filterRiwayatQuery>;
export type EksporRiwayat = z.infer<typeof eksporRiwayatQuery>;
export type FilterData = Pick<FilterRiwayat, "bulan" | "idKelas" | "status" | "search">;
