import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";

export const daftarKelasQuery = z.object({
  tingkat: z.coerce.number().int().min(7).max(9).optional(),
});

export const idParams = z.object({
  id: z.coerce.number({ error: "ID tidak valid." }).int().positive("ID tidak valid."),
});

const filterMurid = {
  search: z.string().trim().max(100).optional().default(""),
  status: z.enum(["semua", "aktif", "nonaktif"]).optional().default("semua"),
};

export const daftarMuridQuery = z.object({ ...filterMurid, ...fieldPaginasi });
export const eksporMuridQuery = z.object(filterMurid);

export const cariMuridQuery = z.object({
  q: z.string().trim().min(2, "Ketik minimal 2 huruf.").max(100),
});

export const daftarGuruQuery = z.object({
  search: z.string().trim().max(100).optional().default(""),
  tanpaAkun: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export type DaftarKelasQuery = z.infer<typeof daftarKelasQuery>;
export type IdParams = z.infer<typeof idParams>;
export type DaftarMuridQuery = z.infer<typeof daftarMuridQuery>;
export type EksporMuridQuery = z.infer<typeof eksporMuridQuery>;
export type CariMuridQuery = z.infer<typeof cariMuridQuery>;
export type DaftarGuruQuery = z.infer<typeof daftarGuruQuery>;
