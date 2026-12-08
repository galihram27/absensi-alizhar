import { z } from "zod";
import { fieldTanggal } from "../orang-tua.schema.js";

export const kehadiranQuery = z.object({ tanggal: fieldTanggal.optional() });

export type KehadiranQuery = z.infer<typeof kehadiranQuery>;
