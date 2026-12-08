import { z } from "zod";

// Skema yang dipakai beberapa fitur portal Orang Tua.

export const fieldIdMurid = z.coerce.number({ error: "ID siswa tidak valid." }).int().positive("ID siswa tidak valid.");

export const fieldTanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");

export const fieldBulan = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Bulan harus berformat YYYY-MM.");

/** Parameter :idMurid pada /api/orang-tua/anak/:idMurid/... */
export const idMuridParams = z.object({ idMurid: fieldIdMurid });

export type IdMuridParams = z.infer<typeof idMuridParams>;
