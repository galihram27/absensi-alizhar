import type { RequestHandler } from "express";
import { AppError } from "../lib/AppError.js";
import { bacaToken, NAMA_COOKIE } from "../lib/token.js";
import { validasiSesi } from "../modules/auth/auth.service.js";

/** Wajib login: baca cookie JWT, pastikan akun masih ada & aktif, isi req.user. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token: unknown = req.cookies?.[NAMA_COOKIE];
  const payload = typeof token === "string" ? bacaToken(token) : null;
  if (!payload) {
    next(new AppError(401, "Silakan login terlebih dahulu."));
    return;
  }
  validasiSesi(payload.sub)
    .then((user) => {
      req.user = user;
      next();
    })
    .catch(next);
};
