import type { Request, Response } from "express";
import { kirimBerkas } from "../../../lib/ekspor.js";
import type { EksporRiwayat, FilterRiwayat } from "./riwayat.schema.js";
import * as service from "./riwayat.service.js";

export async function daftar(req: Request, res: Response) {
  const { page, limit, ...filter } = req.query as unknown as FilterRiwayat;
  res.status(200).json(await service.daftar(filter, page, limit));
}

export async function ekspor(req: Request, res: Response) {
  const { format, ...filter } = req.query as unknown as EksporRiwayat;
  kirimBerkas(res, await service.ekspor(filter, format));
}
