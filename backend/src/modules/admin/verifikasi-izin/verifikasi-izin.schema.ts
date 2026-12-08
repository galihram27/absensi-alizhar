import { z } from "zod";
import { daftarPengajuanQuery } from "../../umum/izin.schema.js";

export const daftarIzinAdminQuery = daftarPengajuanQuery.extend({
  search: z.string().trim().max(100).optional(),
  idKelas: z.coerce.number({ error: "ID kelas tidak valid." }).int().positive("ID kelas tidak valid.").optional(),
});

export type DaftarIzinAdminQuery = z.infer<typeof daftarIzinAdminQuery>;
