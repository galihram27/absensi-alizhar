import type { Request, Response } from "express";
import type { AmbilAbsensiQuery, IdJadwalParams, SimpanAbsensiBody } from "./absensi.schema.js";
import * as service from "./absensi.service.js";

export async function ambil(req: Request, res: Response) {
  const { idJadwal } = req.params as unknown as IdJadwalParams;
  const { tanggal } = req.query as unknown as AmbilAbsensiQuery;
  res.status(200).json(await service.ambil(req.user!.id, idJadwal, tanggal));
}

export async function simpan(req: Request, res: Response) {
  const { idJadwal } = req.params as unknown as IdJadwalParams;
  res.status(200).json(await service.simpan(req.user!.id, idJadwal, req.body as SimpanAbsensiBody));
}
