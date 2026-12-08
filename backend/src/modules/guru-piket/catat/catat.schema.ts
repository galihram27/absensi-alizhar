import { z } from "zod";

export const cariMuridQuery = z.object({
  q: z.string({ error: "Kata kunci wajib diisi." }).trim().min(2, "Ketik minimal 2 huruf nama atau NIS.").max(100),
});

export const catatKeterlambatanBody = z.object({
  idMurid: z.number({ error: "Siswa wajib dipilih." }).int().positive("Siswa wajib dipilih."),
  catatan: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional(),
});

export const idKeterlambatanParams = z.object({
  id: z.coerce.number({ error: "ID tidak valid." }).int().positive("ID tidak valid."),
});

export type CariMuridQuery = z.infer<typeof cariMuridQuery>;
export type CatatKeterlambatanBody = z.infer<typeof catatKeterlambatanBody>;
export type IdKeterlambatanParams = z.infer<typeof idKeterlambatanParams>;
