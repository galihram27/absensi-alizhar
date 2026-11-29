import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { eksporLaporanQuery, filterLaporanQuery } from "../laporan.schema.js";
import * as controller from "./izin.controller.js";

// Dipasang di /api/admin/laporan/izin
export const izinRouter = Router();

izinRouter.get("/", validate(filterLaporanQuery, "query"), asyncHandler(controller.daftar));
izinRouter.get("/export", validate(eksporLaporanQuery, "query"), asyncHandler(controller.ekspor));
