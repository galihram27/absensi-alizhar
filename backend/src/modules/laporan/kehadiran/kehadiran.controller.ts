import type { Request, Response } from "express";
import { kirimBerkas } from "../../../lib/ekspor.js";
import type { EksporLaporan, FilterLaporan, IdKelasParams } from "../laporan.schema.js";
import * as service from "./kehadiran.service.js";

export async function daftar(req: Request, res: Response) {
  const { page, limit, ...filter } = req.query as unknown as FilterLaporan;
  res.status(200).json(await service.daftar(filter, page, limit));
}

export async function ekspor(req: Request, res: Response) {
  const { format, ...filter } = req.query as unknown as EksporLaporan;
  kirimBerkas(res, await service.ekspor(filter, format));
}

export async function eksporRincian(req: Request, res: Response) {
  const { idKelas } = req.params as unknown as IdKelasParams;
  const { format, ...filter } = req.query as unknown as EksporLaporan;
  kirimBerkas(res, await service.eksporRincian(idKelas, filter, format));
}
