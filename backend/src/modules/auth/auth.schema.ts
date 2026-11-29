import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string({ error: "Username/NIK wajib diisi." }).trim().min(1, "Username/NIK wajib diisi.").max(100),
  password: z.string({ error: "Password wajib diisi." }).min(1, "Password wajib diisi.").max(200),
  ingatPerangkat: z.boolean().optional().default(false),
});

export const gantiPasswordSchema = z
  .object({
    passwordLama: z.string({ error: "Password lama wajib diisi." }).min(1, "Password lama wajib diisi.").max(200),
    passwordBaru: z
      .string({ error: "Password baru wajib diisi." })
      .min(8, "Password baru minimal 8 karakter.")
      .max(200, "Password baru terlalu panjang."),
  })
  .refine((d) => d.passwordBaru !== d.passwordLama, {
    message: "Password baru harus berbeda dari password lama.",
    path: ["passwordBaru"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type GantiPasswordInput = z.infer<typeof gantiPasswordSchema>;
