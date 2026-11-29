import type { Role } from "@prisma/client";
import jwt from "jsonwebtoken";
import { ambilJwtSecret, env } from "./env.js";

export const NAMA_COOKIE = "token";
export const MASA_INGAT_PERANGKAT_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari

export type PayloadToken = { sub: number; role: Role };

export function buatToken(payload: PayloadToken, ingatPerangkat: boolean): string {
  return jwt.sign({ role: payload.role }, ambilJwtSecret(), {
    subject: String(payload.sub),
    expiresIn: ingatPerangkat ? "30d" : (env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] & string),
  });
}

/** Mengembalikan payload bila token sah dan belum kedaluwarsa, selain itu null. */
export function bacaToken(token: string): PayloadToken | null {
  try {
    const hasil = jwt.verify(token, ambilJwtSecret());
    if (typeof hasil === "string" || !hasil.sub) return null;
    const id = Number(hasil.sub);
    const role = (hasil as { role?: unknown }).role;
    if (!Number.isInteger(id) || (role !== "ADMIN" && role !== "GURU" && role !== "ORANG_TUA")) return null;
    return { sub: id, role };
  } catch {
    return null;
  }
}
