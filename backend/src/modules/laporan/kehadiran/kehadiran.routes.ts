import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { eksporLaporanQuery, filterLaporanQuery, idKelasParams } from "../laporan.schema.js";
import * as controller from "./kehadiran.controller.js";

// Dipasang di /api/admin/laporan/kehadiran
export const kehadiranRouter = Router();

kehadiranRouter.get("/", validate(filterLaporanQuery, "query"), asyncHandler(controller.daftar));
kehadiranRouter.get("/export", validate(eksporLaporanQuery, "query"), asyncHandler(controller.ekspor));
kehadiranRouter.get(
  "/:idKelas/rincian",
  validate(idKelasParams, "params"),
  validate(eksporLaporanQuery, "query"),
  asyncHandler(controller.eksporRincian),
);
