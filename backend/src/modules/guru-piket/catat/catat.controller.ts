import type { Request, Response } from "express";
import { antreanHariIni } from "../guru-piket.bersama.js";
import type { CariMuridQuery, CatatKeterlambatanBody, IdKeterlambatanParams } from "./catat.schema.js";
import * as service from "./catat.service.js";

export async function cariMurid(req: Request, res: Response) {
  const { q } = req.query as unknown as CariMuridQuery;
  res.status(200).json(await service.cariMurid(q));
}

export async function hariIni(req: Request, res: Response) {
  res.status(200).json(await antreanHariIni(req.user!.id, new Date()));
}

export async function catat(req: Request, res: Response) {
  res.status(201).json(await service.catat(req.user!.id, req.body as CatatKeterlambatanBody));
}

export async function selesaikan(req: Request, res: Response) {
  const { id } = req.params as unknown as IdKeterlambatanParams;
  res.status(200).json(await service.selesaikan(req.user!.id, id));
}
