import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { eksporLaporanQuery, filterLaporanQuery } from "../laporan.schema.js";
import * as controller from "./aktivitas.controller.js";

// Dipasang di /api/admin/laporan/aktivitas
export const aktivitasRouter = Router();

aktivitasRouter.get("/", validate(filterLaporanQuery, "query"), asyncHandler(controller.daftar));
aktivitasRouter.get("/export", validate(eksporLaporanQuery, "query"), asyncHandler(controller.ekspor));
