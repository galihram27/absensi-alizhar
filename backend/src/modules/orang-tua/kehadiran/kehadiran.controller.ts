import type { Request, Response } from "express";
import type { IdMuridParams } from "../orang-tua.schema.js";
import type { KehadiranHarianQuery, KehadiranQuery } from "./kehadiran.schema.js";
import * as service from "./kehadiran.service.js";

export async function ambil(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  const { tanggal } = req.query as unknown as KehadiranQuery;
  res.status(200).json(await service.ambil(req.user!.id, idMurid, tanggal));
}

export async function harian(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  const { periode, bulan } = req.query as unknown as KehadiranHarianQuery;
  res.status(200).json(await service.harian(req.user!.id, idMurid, periode, bulan));
}

export async function semester(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  res.status(200).json(await service.semester(req.user!.id, idMurid));
}
