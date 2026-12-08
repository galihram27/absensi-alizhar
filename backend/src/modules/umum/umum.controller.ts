import path from "node:path";
import type { Request, Response } from "express";
import { FOLDER_LAMPIRAN_IZIN } from "../../middleware/uploadLampiran.js";
import * as izinService from "./izin.service.js";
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

/** Lampiran izin dibuka di tab baru (inline); nama file asli dikirim lewat Content-Disposition. */
export async function lampiranIzin(req: Request, res: Response) {
  const { id } = req.params as unknown as IdParams;
  const lampiran = await izinService.ambilLampiran(req.user!, id);
  res.setHeader("Content-Type", lampiran.mime);
  res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(lampiran.nama)}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  // path.basename mencegah nama berkas di DB keluar dari folder lampiran.
  res.sendFile(path.basename(lampiran.berkas), { root: FOLDER_LAMPIRAN_IZIN }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: "File lampiran tidak ditemukan di server." });
  });
}
