import { z } from "zod";

const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");

export const idJadwalParams = z.object({
  idJadwal: z.coerce.number({ error: "ID jadwal tidak valid." }).int().positive("ID jadwal tidak valid."),
});

/** ?tanggal= opsional; bila kosong dipakai tanggal hari ini. */
export const ambilAbsensiQuery = z.object({ tanggal: tanggal.optional() });

export const simpanAbsensiBody = z.object({
  tanggal,
  entri: z
    .array(
      z.object({
        idMurid: z.number({ error: "ID murid tidak valid." }).int().positive(),
        status: z.enum(["HADIR", "IZIN", "SAKIT", "ALFA"], { error: "Status presensi tidak valid." }),
      }),
    )
    .min(1, "Daftar presensi tidak boleh kosong."),
});

export type IdJadwalParams = z.infer<typeof idJadwalParams>;
export type AmbilAbsensiQuery = z.infer<typeof ambilAbsensiQuery>;
export type SimpanAbsensiBody = z.infer<typeof simpanAbsensiBody>;
