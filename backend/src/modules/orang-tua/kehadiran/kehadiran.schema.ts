import { z } from "zod";
import { fieldBulan, fieldTanggal } from "../orang-tua.schema.js";

export const kehadiranQuery = z.object({ tanggal: fieldTanggal.optional() });

/** Tab "Minggu ini" / "Bulan ini". `bulan` hanya dipakai untuk periode BULAN (bawaan bulan berjalan). */
export const kehadiranHarianQuery = z.object({
  periode: z.enum(["MINGGU", "BULAN"], { error: "Periode harus MINGGU atau BULAN." }).default("MINGGU"),
  bulan: fieldBulan.optional(),
});

export type KehadiranQuery = z.infer<typeof kehadiranQuery>;
export type KehadiranHarianQuery = z.infer<typeof kehadiranHarianQuery>;
