import { z } from "zod";
import { fieldBulan, fieldTanggal, idMuridParams } from "../orang-tua.schema.js";

export const riwayatQuery = z.object({ bulan: fieldBulan.optional() });

export const rincianParams = idMuridParams.extend({ tanggal: fieldTanggal });

export type RiwayatQuery = z.infer<typeof riwayatQuery>;
export type RincianParams = z.infer<typeof rincianParams>;
