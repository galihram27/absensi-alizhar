import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./riwayat.controller.js";
import { eksporRiwayatQuery, filterRiwayatQuery } from "./riwayat.schema.js";

// Dipasang di /api/piket/riwayat
export const riwayatRouter = Router();

// GET /api/piket/riwayat?bulan=YYYY-MM&idKelas=&status=&search=&page=&limit=
riwayatRouter.get("/", validate(filterRiwayatQuery, "query"), asyncHandler(controller.daftar));
// GET /api/piket/riwayat/export?bulan=&idKelas=&status=&search=&format=pdf|xlsx
riwayatRouter.get("/export", validate(eksporRiwayatQuery, "query"), asyncHandler(controller.ekspor));
