import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";
import { fieldBulan, fieldTanggal, idMuridParams } from "../orang-tua.schema.js";

export const riwayatQuery = z.object({ bulan: fieldBulan.optional() });

export const rincianParams = idMuridParams.extend({ tanggal: fieldTanggal });

/** Filter "Semua status" di Riwayat Presensi. TERLAMBAT = catatan gerbang + sesi Hadir Terlambat. */
export const FILTER_STATUS_SESI = ["HADIR", "TERLAMBAT", "IZIN", "SAKIT", "ALFA"] as const;

/** Riwayat per sesi: rentang tanggal (bawaan awal bulan s.d. hari ini), filter status, paginasi. */
export const riwayatSesiQuery = z.object({
  dari: fieldTanggal.optional(),
  sampai: fieldTanggal.optional(),
  status: z.enum(FILTER_STATUS_SESI, { error: "Status tidak valid." }).optional(),
  ...fieldPaginasi,
});

export type RiwayatQuery = z.infer<typeof riwayatQuery>;
export type RincianParams = z.infer<typeof rincianParams>;
export type RiwayatSesiQuery = z.infer<typeof riwayatSesiQuery>;
