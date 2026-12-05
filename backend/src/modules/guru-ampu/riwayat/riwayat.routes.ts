import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./riwayat.controller.js";
import { eksporRiwayatQuery, eksporSesiQuery, filterRiwayatQuery, sesiParams } from "./riwayat.schema.js";

// Dipasang di /api/guru/riwayat
export const riwayatRouter = Router();

// GET /api/guru/riwayat?dari=&sampai=&idKelas=&page=&limit=
riwayatRouter.get("/", validate(filterRiwayatQuery, "query"), asyncHandler(controller.daftar));
// GET /api/guru/riwayat/export?dari=&sampai=&idKelas=&format=pdf|xlsx  (sebelum /:idJadwal agar tidak tertangkap)
riwayatRouter.get("/export", validate(eksporRiwayatQuery, "query"), asyncHandler(controller.ekspor));
// GET /api/guru/riwayat/:idJadwal/:tanggal → daftar murid satu sesi
riwayatRouter.get("/:idJadwal/:tanggal", validate(sesiParams, "params"), asyncHandler(controller.detail));
// GET /api/guru/riwayat/:idJadwal/:tanggal/export?format=pdf|xlsx
riwayatRouter.get(
  "/:idJadwal/:tanggal/export",
  validate(sesiParams, "params"),
  validate(eksporSesiQuery, "query"),
  asyncHandler(controller.eksporSesi),
);
