import type { Request, Response } from "express";
import { antreanHariIni } from "../guru-piket.bersama.js";

// Dashboard piket = antrean keterlambatan hari ini (pencarian & filter tingkat dilakukan di browser).
export async function ambil(req: Request, res: Response) {
  res.status(200).json(await antreanHariIni(req.user!.id, new Date()));
}
