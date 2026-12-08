import type { Request, Response } from "express";
import type { AktivitasQuery } from "./aktivitas.schema.js";
import * as service from "./aktivitas.service.js";

export async function daftar(req: Request, res: Response) {
  const { idMurid } = req.query as unknown as AktivitasQuery;
  res.status(200).json(await service.daftar(req.user!.id, idMurid));
}
