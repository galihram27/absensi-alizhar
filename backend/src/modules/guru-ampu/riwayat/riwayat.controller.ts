import type { Request, Response } from "express";
import { kirimBerkas } from "../../../lib/ekspor.js";
import type { EksporRiwayat, EksporSesi, FilterRiwayat, SesiParams } from "./riwayat.schema.js";
import * as service from "./riwayat.service.js";

export async function daftar(req: Request, res: Response) {
  const { page, limit, ...filter } = req.query as unknown as FilterRiwayat;
  res.status(200).json(await service.daftar(req.user!.id, filter, page, limit));
}

export async function ekspor(req: Request, res: Response) {
  const { format, ...filter } = req.query as unknown as EksporRiwayat;
  kirimBerkas(res, await service.ekspor(req.user!.id, filter, format));
}

export async function detail(req: Request, res: Response) {
  const { idJadwal, tanggal } = req.params as unknown as SesiParams;
  res.status(200).json(await service.detail(req.user!.id, idJadwal, tanggal));
}

export async function eksporSesi(req: Request, res: Response) {
  const { idJadwal, tanggal } = req.params as unknown as SesiParams;
  const { format } = req.query as unknown as EksporSesi;
  kirimBerkas(res, await service.eksporSesi(req.user!.id, idJadwal, tanggal, format));
}
