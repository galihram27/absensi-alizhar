import type { CookieOptions, Request, Response } from "express";
import { adalahProduksi } from "../../lib/env.js";
import { MASA_INGAT_PERANGKAT_MS, NAMA_COOKIE } from "../../lib/token.js";
import type { GantiPasswordInput, LoginInput } from "./auth.schema.js";
import * as authService from "./auth.service.js";

const opsiCookieDasar: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: adalahProduksi,
  path: "/",
};

export async function login(req: Request, res: Response) {
  const input = req.body as LoginInput;
  const { token, profil } = await authService.login(input);
  // Ingat perangkat → cookie 30 hari; tidak → cookie sesi (hilang saat browser ditutup).
  res.cookie(NAMA_COOKIE, token, input.ingatPerangkat ? { ...opsiCookieDasar, maxAge: MASA_INGAT_PERANGKAT_MS } : opsiCookieDasar);
  res.status(200).json(profil);
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(NAMA_COOKIE, opsiCookieDasar);
  res.status(200).json({ message: "Berhasil keluar." });
}

export async function me(req: Request, res: Response) {
  res.status(200).json(await authService.ambilProfil(req.user!.id));
}

export async function gantiPassword(req: Request, res: Response) {
  await authService.gantiPassword(req.user!.id, req.body as GantiPasswordInput);
  res.status(200).json({ message: "Password berhasil diubah." });
}
