import type { Request, Response } from "express";
import * as dashboardService from "./dashboard.service.js";

export async function ambil(_req: Request, res: Response) {
  res.status(200).json(await dashboardService.ambilDashboard());
}
