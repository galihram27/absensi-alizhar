import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { eksporLaporanQuery, filterLaporanQuery } from "../laporan.schema.js";
import * as controller from "./keterlambatan.controller.js";

// Dipasang di /api/admin/laporan/keterlambatan
export const keterlambatanRouter = Router();

keterlambatanRouter.get("/", validate(filterLaporanQuery, "query"), asyncHandler(controller.daftar));
keterlambatanRouter.get("/export", validate(eksporLaporanQuery, "query"), asyncHandler(controller.ekspor));
