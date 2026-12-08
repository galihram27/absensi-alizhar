import type { Request, Response } from "express";
import * as service from "./anak.service.js";

export async function daftar(req: Request, res: Response) {
  res.status(200).json(await service.daftar(req.user!.id));
}
