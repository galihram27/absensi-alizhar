import { z } from "zod";

export const daftarNotifikasiQuery = z.object({
  belumDibaca: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const idParams = z.object({
  id: z.coerce.number({ error: "ID tidak valid." }).int().positive("ID tidak valid."),
});

export type DaftarNotifikasiQuery = z.infer<typeof daftarNotifikasiQuery>;
export type IdParams = z.infer<typeof idParams>;
