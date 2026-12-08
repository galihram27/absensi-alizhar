import type { Request, Response } from "express";
import type { AjukanIzinBody, DaftarIzinQuery } from "./pengajuan-izin.schema.js";
import * as service from "./pengajuan-izin.service.js";

export async function daftar(req: Request, res: Response) {
  const { idMurid } = req.query as unknown as DaftarIzinQuery;
  res.status(200).json(await service.daftar(req.user!.id, idMurid));
}

export async function ajukan(req: Request, res: Response) {
  res.status(201).json(await service.ajukan(req.user!.id, req.body as AjukanIzinBody, req.file));
}
