import { z } from "zod";
import { HARI_SEKOLAH } from "../../../lib/jamPelajaran.js";

export const filterJadwalQuery = z.object({
  hari: z.enum(HARI_SEKOLAH, { error: "Hari tidak valid." }).optional(),
  idKelas: z.coerce.number({ error: "ID kelas tidak valid." }).int().positive("ID kelas tidak valid.").optional(),
  idMapel: z.coerce.number({ error: "ID mapel tidak valid." }).int().positive("ID mapel tidak valid.").optional(),
});

export type FilterJadwal = z.infer<typeof filterJadwalQuery>;
