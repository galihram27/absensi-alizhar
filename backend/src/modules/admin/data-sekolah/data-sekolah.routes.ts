import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./data-sekolah.controller.js";
import { cariMuridQuery, daftarGuruQuery, daftarKelasQuery, daftarMuridQuery, eksporMuridQuery, idParams } from "./data-sekolah.schema.js";

// Dipasang di /api/admin (path lengkap: /api/admin/kelas, /api/admin/murid/:id, /api/admin/guru)
export const dataSekolahRouter = Router();

dataSekolahRouter.get("/kelas", validate(daftarKelasQuery, "query"), asyncHandler(controller.daftarKelas));

dataSekolahRouter.get(
  "/kelas/:id/murid",
  validate(idParams, "params"),
  validate(daftarMuridQuery, "query"),
  asyncHandler(controller.daftarMurid),
);

dataSekolahRouter.get(
  "/kelas/:id/murid/export",
  validate(idParams, "params"),
  validate(eksporMuridQuery, "query"),
  asyncHandler(controller.eksporMurid),
);

// Harus sebelum "/murid/:id" agar "search" tidak dibaca sebagai id.
dataSekolahRouter.get("/murid/search", validate(cariMuridQuery, "query"), asyncHandler(controller.cariMurid));

dataSekolahRouter.get("/murid/:id", validate(idParams, "params"), asyncHandler(controller.detailMurid));

dataSekolahRouter.get("/guru", validate(daftarGuruQuery, "query"), asyncHandler(controller.daftarGuru));
