import type { Request, Response } from "express";
import type { CariMuridQuery, DaftarGuruQuery, DaftarKelasQuery, DaftarMuridQuery, EksporMuridQuery, IdParams } from "./data-sekolah.schema.js";
import * as service from "./data-sekolah.service.js";

export async function daftarKelas(req: Request, res: Response) {
  const { tingkat } = req.query as unknown as DaftarKelasQuery;
  res.status(200).json(await service.daftarKelas(tingkat));
}

export async function daftarMurid(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  const { search, status, page, limit } = req.query as unknown as DaftarMuridQuery;
  res.status(200).json(await service.daftarMurid(id, { search, status }, page, limit));
}

export async function eksporMurid(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  const { search, status } = req.query as unknown as EksporMuridQuery;
  const { isi, namaFile } = await service.eksporMurid(id, { search, status });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${namaFile}"`);
  res.status(200).send(isi);
}

export async function detailMurid(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  res.status(200).json(await service.detailMurid(id));
}

export async function cariMurid(req: Request, res: Response) {
  const { q } = req.query as unknown as CariMuridQuery;
  res.status(200).json(await service.cariMurid(q));
}

export async function daftarGuru(req: Request, res: Response) {
  res.status(200).json(await service.daftarGuru(req.query as unknown as DaftarGuruQuery));
}
