import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";

const nik = z
  .string({ error: "NIK wajib diisi." })
  .trim()
  .regex(/^\d{16}$/, "NIK harus 16 digit angka.");

const nama = z.string({ error: "Nama wajib diisi." }).trim().min(1, "Nama wajib diisi.").max(100, "Nama maksimal 100 karakter.");

// Email & no. HP opsional: string kosong dianggap "tidak diisi" (null).
const email = z
  .string()
  .trim()
  .max(100)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .refine((v) => v === null || v === undefined || z.email().safeParse(v).success, "Format email tidak valid.");

const noHp = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, "")) // "0812-3456 789" → "08123456789"
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .refine((v) => v === null || v === undefined || /^(\+62|62|0)8\d{7,12}$/.test(v), "Nomor HP tidak valid (contoh: 0812xxxxxxxx).");

const hubungan = z.enum(["AYAH", "IBU", "WALI"], { error: "Hubungan harus Ayah, Ibu, atau Wali." });

export const daftarOrangTuaQuery = z.object({
  search: z.string().trim().max(100).optional().default(""),
  idKelas: z.coerce.number().int().positive().optional(),
  ...fieldPaginasi,
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const buatOrangTuaBody = z.object({
  nik,
  nama,
  email,
  noHp,
  anak: z
    .array(z.object({ idMurid: z.number().int().positive(), hubungan }))
    .max(10)
    .default([]),
  buatAkun: z.boolean().default(false),
});

export const ubahOrangTuaBody = z.object({
  nik: nik.optional(),
  nama: nama.optional(),
  email,
  noHp,
});

export const hubungkanMuridBody = z.object({
  idMurid: z.number({ error: "Murid wajib dipilih." }).int().positive(),
  hubungan,
});

export const idParams = z.object({
  id: z.coerce.number({ error: "ID tidak valid." }).int().positive("ID tidak valid."),
});

export const idMuridParams = idParams.extend({
  idMurid: z.coerce.number({ error: "ID murid tidak valid." }).int().positive("ID murid tidak valid."),
});

export type DaftarOrangTuaQuery = z.infer<typeof daftarOrangTuaQuery>;
export type BuatOrangTuaBody = z.infer<typeof buatOrangTuaBody>;
export type UbahOrangTuaBody = z.infer<typeof ubahOrangTuaBody>;
export type HubungkanMuridBody = z.infer<typeof hubungkanMuridBody>;
export type IdParams = z.infer<typeof idParams>;
export type IdMuridParams = z.infer<typeof idMuridParams>;
