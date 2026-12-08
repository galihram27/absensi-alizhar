import { z } from "zod";
import { fieldPaginasi } from "../../lib/paginasi.js";

// Skema bersama daftar & verifikasi pengajuan izin (wali kelas dan admin).

export const fieldStatusPengajuan = z.enum(["MENUNGGU", "DISETUJUI", "DITOLAK"], { error: "Status tidak valid." });

export const daftarPengajuanQuery = z.object({ status: fieldStatusPengajuan.optional(), ...fieldPaginasi, limit: z.coerce.number().int().min(1).max(100).default(10) });

export const verifikasiIzinBody = z
  .object({
    status: z.enum(["DISETUJUI", "DITOLAK"], { error: "Pilih setujui atau tolak." }),
    catatan: z.string().trim().max(255, "Catatan maksimal 255 karakter.").optional(),
  })
  .refine((b) => b.status === "DISETUJUI" || (b.catatan ?? "").length > 0, {
    message: "Tuliskan alasan penolakan agar orang tua mengetahuinya.",
    path: ["catatan"],
  });

export type DaftarPengajuanQuery = z.infer<typeof daftarPengajuanQuery>;
export type VerifikasiIzinBody = z.infer<typeof verifikasiIzinBody>;
