import type { Request, Response } from "express";
import type { IdMuridParams } from "../orang-tua.schema.js";
import type { RincianParams, RiwayatQuery, RiwayatSesiQuery } from "./riwayat.schema.js";
import * as service from "./riwayat.service.js";

export async function daftar(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  const { bulan } = req.query as unknown as RiwayatQuery;
  res.status(200).json(await service.daftar(req.user!.id, idMurid, bulan));
}

export async function rincian(req: Request, res: Response) {
  const { idMurid, tanggal } = req.params as unknown as RincianParams;
  res.status(200).json(await service.rincian(req.user!.id, idMurid, tanggal));
}

export async function daftarSesi(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  res.status(200).json(await service.daftarSesi(req.user!.id, idMurid, req.query as unknown as RiwayatSesiQuery));
}
