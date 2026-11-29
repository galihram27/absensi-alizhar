import { z } from "zod";
import { fieldPaginasi } from "../../../lib/paginasi.js";

// Username guru/admin: huruf kecil, angka, titik, garis bawah, strip. Tidak boleh 16 digit (bentrok dengan NIK).
export const username = z
  .string({ error: "Username wajib diisi." })
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter.")
  .max(50, "Username maksimal 50 karakter.")
  .regex(/^[a-z0-9._-]+$/, "Username hanya boleh huruf kecil, angka, titik, garis bawah, dan strip.")
  .refine((v) => !/^\d{16}$/.test(v), "Username tidak boleh berupa 16 digit angka (format NIK).");

const nama = z.string({ error: "Nama wajib diisi." }).trim().min(1, "Nama wajib diisi.").max(100, "Nama maksimal 100 karakter.");

export const daftarAkunQuery = z.object({
  search: z.string().trim().max(100).optional().default(""),
  role: z.enum(["ADMIN", "GURU", "ORANG_TUA"]).optional(),
  status: z.enum(["AKTIF", "NONAKTIF"]).optional(),
  ...fieldPaginasi,
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

/** Isi form "Tambah Akun Baru" bergantung pada role. Password selalu dibuat otomatis oleh sistem. */
export const buatAkunBody = z.discriminatedUnion("role", [
  z.object({ role: z.literal("ADMIN"), nama, username }),
  z.object({ role: z.literal("GURU"), idGuru: z.number({ error: "Guru wajib dipilih." }).int().positive(), username }),
  z.object({ role: z.literal("ORANG_TUA"), idOrangTua: z.number({ error: "Orang tua wajib dipilih." }).int().positive() }),
]);

export const ubahAkunBody = z.object({
  username: username.optional(),
  status: z.enum(["AKTIF", "NONAKTIF"]).optional(),
});

export const kandidatQuery = z.object({
  role: z.enum(["GURU", "ORANG_TUA"]),
  search: z.string().trim().max(100).optional().default(""),
});

export const idParams = z.object({
  id: z.coerce.number({ error: "ID tidak valid." }).int().positive("ID tidak valid."),
});

export type DaftarAkunQuery = z.infer<typeof daftarAkunQuery>;
export type BuatAkunBody = z.infer<typeof buatAkunBody>;
export type UbahAkunBody = z.infer<typeof ubahAkunBody>;
export type KandidatQuery = z.infer<typeof kandidatQuery>;
export type IdParams = z.infer<typeof idParams>;
