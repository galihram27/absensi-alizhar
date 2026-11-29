import type { Request, Response } from "express";
import type {
  BuatOrangTuaBody,
  DaftarOrangTuaQuery,
  HubungkanMuridBody,
  IdMuridParams,
  IdParams,
  UbahOrangTuaBody,
} from "./orang-tua.schema.js";
import * as service from "./orang-tua.service.js";

export async function daftar(req: Request, res: Response) {
  const { search, idKelas, page, limit } = req.query as unknown as DaftarOrangTuaQuery;
  res.status(200).json(await service.daftar({ search, idKelas }, page, limit));
}

export async function detail(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.detail(id));
}

export async function buat(req: Request, res: Response) {
  res.status(201).json(await service.buat(req.body as BuatOrangTuaBody, req.user!.id));
}

export async function ubah(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.ubah(id, req.body as UbahOrangTuaBody, req.user!.id));
}

export async function hapus(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  await service.hapus(id, req.user!.id);
  res.status(200).json({ message: "Data orang tua berhasil dihapus." });
}

export async function hubungkanMurid(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.hubungkanMurid(id, req.body as HubungkanMuridBody, req.user!.id));
}

export async function lepasMurid(req: Request, res: Response) {
  const { id, idMurid } = req.params as unknown as IdMuridParams;
  res.status(200).json(await service.lepasMurid(id, idMurid, req.user!.id));
}
