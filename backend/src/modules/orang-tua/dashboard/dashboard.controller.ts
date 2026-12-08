import type { Request, Response } from "express";
import type { IdMuridParams } from "../orang-tua.schema.js";
import * as service from "./dashboard.service.js";

export async function ambil(req: Request, res: Response) {
  const { idMurid } = req.params as unknown as IdMuridParams;
  res.status(200).json(await service.ambil(req.user!.id, idMurid));
}
