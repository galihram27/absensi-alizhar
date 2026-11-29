import type { Request, Response } from "express";
import type { LogSyncQuery } from "./sinkronisasi.schema.js";
import * as service from "./sinkronisasi.service.js";

export async function jalankan(req: Request, res: Response) {
  res.status(200).json(await service.jalankanSinkronisasi(req.user!.id));
}

export async function daftarLog(req: Request, res: Response) {
  const { limit } = req.query as unknown as LogSyncQuery;
  res.status(200).json(await service.daftarLog(limit));
}
