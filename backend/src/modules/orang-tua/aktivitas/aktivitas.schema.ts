import { z } from "zod";
import { fieldIdMurid } from "../orang-tua.schema.js";

export const aktivitasQuery = z.object({ idMurid: fieldIdMurid });

export type AktivitasQuery = z.infer<typeof aktivitasQuery>;
