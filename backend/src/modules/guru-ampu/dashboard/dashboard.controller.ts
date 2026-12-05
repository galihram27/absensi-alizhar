import type { Request, Response } from "express";
import * as service from "./dashboard.service.js";

export async function ambil(req: Request, res: Response) {
  res.status(200).json(await service.ambilDashboard(req.user!.id));
}
