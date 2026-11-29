import type { Role } from "@prisma/client";
import type { RequestHandler } from "express";
import { AppError } from "../lib/AppError.js";
import { adalahGuruPiket } from "../modules/auth/auth.service.js";

const PESAN_TERLARANG = "Anda tidak memiliki akses ke halaman ini.";

/** Dipasang setelah requireAuth. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError(401, "Silakan login terlebih dahulu."));
      return;
    }
    next(roles.includes(req.user.role) ? undefined : new AppError(403, PESAN_TERLARANG));
  };
}

/** Portal Guru Piket: akun GURU yang punya jadwal piket (hari mana pun). */
export const requireGuruPiket: RequestHandler = (req, _res, next) => {
  if (!req.user || req.user.role !== "GURU") {
    next(new AppError(403, PESAN_TERLARANG));
    return;
  }
  adalahGuruPiket(req.user.id)
    .then((piket) => next(piket ? undefined : new AppError(403, "Anda tidak terdaftar sebagai guru piket.")))
    .catch(next);
};
