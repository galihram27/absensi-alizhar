import type { Request, Response } from "express";
import type { DaftarNotifikasiQuery, IdParams } from "./umum.schema.js";
import * as umumService from "./umum.service.js";

export async function ringkasanPublik(_req: Request, res: Response) {
  res.status(200).json(await umumService.ringkasanPublik());
}

export async function tahunAjaranAktif(_req: Request, res: Response) {
  res.status(200).json(await umumService.ambilTahunAjaranAktif());
}

export async function daftarNotifikasi(req: Request, res: Response) {
  const query = req.query as unknown as DaftarNotifikasiQuery;
  res.status(200).json(await umumService.daftarNotifikasi(req.user!.id, query));
}

export async function tandaiDibaca(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  await umumService.tandaiDibaca(req.user!.id, id);
  res.status(200).json({ message: "Notifikasi ditandai dibaca." });
}

export async function tandaiSemuaDibaca(req: Request, res: Response) {
  res.status(200).json(await umumService.tandaiSemuaDibaca(req.user!.id));
}

/** Jam server untuk timer pembinaan di browser (jam laptop bisa meleset). */
export async function waktuServer(_req: Request, res: Response) {
  res.status(200).json({ sekarang: new Date().toISOString() });
}
