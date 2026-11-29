import { z } from "zod";

// Bentuk data dari "website sekolah". Untuk tahap ini sumbernya prisma/data-sinkronisasi.json (dummy).
const wajib = (label: string) => z.string({ error: `${label} wajib ada.` }).trim().min(1, `${label} wajib ada.`);

export const dataSumberSchema = z.object({
  mapel: z.array(z.object({ kode: wajib("Kode mapel"), nama: wajib("Nama mapel") })),
  ruang: z.array(z.object({ kode: wajib("Kode ruang"), nama: wajib("Nama ruang"), gedung: z.string().nullish() })),
  guru: z.array(
    z.object({
      kode: wajib("Kode guru"),
      nama: wajib("Nama guru"),
      nip: z.string().nullish(),
      email: z.string().nullish(),
    }),
  ),
  kelas: z.array(
    z.object({
      nama: wajib("Nama kelas"),
      tingkat: z.number({ error: "Tingkat kelas wajib berupa angka." }).int().min(7).max(9),
      waliKelas: z.string().nullish(), // kode guru
    }),
  ),
  murid: z.array(
    z.object({
      nis: wajib("NIS"),
      nama: wajib("Nama murid"),
      kelas: wajib("Kelas murid"),
      jenisKelamin: z.enum(["LAKI_LAKI", "PEREMPUAN"]).nullish(),
    }),
  ),
});

export type DataSumber = z.infer<typeof dataSumberSchema>;
export type MuridSumber = DataSumber["murid"][number];

export const logSyncQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
export type LogSyncQuery = z.infer<typeof logSyncQuery>;
