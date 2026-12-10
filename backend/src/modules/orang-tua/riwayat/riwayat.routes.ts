import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { idMuridParams } from "../orang-tua.schema.js";
import * as controller from "./riwayat.controller.js";
import { rincianParams, riwayatQuery, riwayatSesiQuery } from "./riwayat.schema.js";

// Dipasang di /api/orang-tua/anak/:idMurid/riwayat
export const riwayatRouter = Router({ mergeParams: true });

// GET ?bulan=YYYY-MM (bawaan bulan berjalan)
riwayatRouter.get("/", validate(idMuridParams, "params"), validate(riwayatQuery, "query"), asyncHandler(controller.daftar));
// GET /sesi?dari&sampai&status&page&limit → satu baris per sesi pelajaran / catatan gerbang.
// Didaftarkan sebelum /:tanggal agar "sesi" tidak dianggap tanggal.
riwayatRouter.get("/sesi", validate(idMuridParams, "params"), validate(riwayatSesiQuery, "query"), asyncHandler(controller.daftarSesi));
// GET /:tanggal → rincian jam pelajaran hari itu
riwayatRouter.get("/:tanggal", validate(rincianParams, "params"), asyncHandler(controller.rincian));
