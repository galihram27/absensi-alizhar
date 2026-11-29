import type { Request, Response } from "express";
import type { BuatAkunBody, DaftarAkunQuery, IdParams, KandidatQuery, UbahAkunBody } from "./akun.schema.js";
import * as service from "./akun.service.js";

export async function daftar(req: Request, res: Response) {
  const { search, role, status, page, limit } = req.query as unknown as DaftarAkunQuery;
  res.status(200).json(await service.daftar({ search, role, status }, page, limit));
}

export async function kandidat(req: Request, res: Response) {
  const { role, search } = req.query as unknown as KandidatQuery;
  res.status(200).json(await service.kandidat(role, search));
}

export async function detail(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.detail(id));
}

export async function buat(req: Request, res: Response) {
  res.status(201).json(await service.buat(req.body as BuatAkunBody, req.user!.id));
}

export async function ubah(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.ubah(id, req.body as UbahAkunBody, req.user!.id));
}

export async function resetPassword(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.resetPassword(id, req.user!.id));
}

export async function hapus(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  await service.hapus(id, req.user!.id);
  res.status(200).json({ message: "Akun berhasil dihapus." });
}
