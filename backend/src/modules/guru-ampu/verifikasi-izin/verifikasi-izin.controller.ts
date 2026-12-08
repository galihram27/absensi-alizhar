import type { Request, Response } from "express";
import type { DaftarPengajuanQuery, VerifikasiIzinBody } from "../../umum/izin.schema.js";
import type { IdParams } from "../../umum/umum.schema.js";
import * as service from "./verifikasi-izin.service.js";

export async function daftar(req: Request, res: Response) {
  res.status(200).json(await service.daftar(req.user!.id, req.query as unknown as DaftarPengajuanQuery));
}

export async function verifikasi(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.verifikasi(req.user!.id, id, req.body as VerifikasiIzinBody));
}
