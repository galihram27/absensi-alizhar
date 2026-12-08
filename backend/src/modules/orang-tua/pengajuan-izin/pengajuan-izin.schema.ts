import { z } from "zod";
import { fieldIdMurid, fieldTanggal } from "../orang-tua.schema.js";

export const daftarIzinQuery = z.object({ idMurid: fieldIdMurid });

// Dikirim sebagai multipart/form-data (semua nilai berupa teks), lampiran di field "lampiran".
export const ajukanIzinBody = z
  .object({
    idMurid: fieldIdMurid,
    jenis: z.enum(["SAKIT", "IZIN_KELUARGA", "DISPENSASI"], { error: "Jenis permohonan tidak valid." }),
    tanggalMulai: fieldTanggal,
    tanggalSelesai: fieldTanggal,
    alasan: z
      .string({ error: "Alasan wajib diisi." })
      .trim()
      .min(5, "Alasan minimal 5 karakter.")
      .max(250, "Alasan maksimal 250 karakter."),
  })
  .refine((b) => b.tanggalSelesai >= b.tanggalMulai, {
    message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    path: ["tanggalSelesai"],
  });

export type DaftarIzinQuery = z.infer<typeof daftarIzinQuery>;
export type AjukanIzinBody = z.infer<typeof ajukanIzinBody>;
