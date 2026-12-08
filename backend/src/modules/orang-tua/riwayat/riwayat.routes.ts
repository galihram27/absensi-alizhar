import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { idMuridParams } from "../orang-tua.schema.js";
import * as controller from "./riwayat.controller.js";
import { rincianParams, riwayatQuery } from "./riwayat.schema.js";

// Dipasang di /api/orang-tua/anak/:idMurid/riwayat
export const riwayatRouter = Router({ mergeParams: true });

// GET ?bulan=YYYY-MM (bawaan bulan berjalan)
riwayatRouter.get("/", validate(idMuridParams, "params"), validate(riwayatQuery, "query"), asyncHandler(controller.daftar));
// GET /:tanggal → rincian jam pelajaran hari itu
riwayatRouter.get("/:tanggal", validate(rincianParams, "params"), asyncHandler(controller.rincian));
