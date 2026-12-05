import type { Request, Response } from "express";
import type { FilterJadwal } from "./jadwal.schema.js";
import * as service from "./jadwal.service.js";

export async function ambil(req: Request, res: Response) {
  const filter = req.query as unknown as FilterJadwal;
  res.status(200).json(await service.ambilJadwal(req.user!.id, filter));
}
