import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { idMuridParams } from "../orang-tua.schema.js";
import * as controller from "./kehadiran.controller.js";
import { kehadiranHarianQuery, kehadiranQuery } from "./kehadiran.schema.js";

// Dipasang di /api/orang-tua/anak/:idMurid/kehadiran
export const kehadiranRouter = Router({ mergeParams: true });

// GET ?tanggal=YYYY-MM-DD (bawaan hari ini) → presensi per jam pelajaran satu hari
kehadiranRouter.get("/", validate(idMuridParams, "params"), validate(kehadiranQuery, "query"), asyncHandler(controller.ambil));
// GET /harian?periode=MINGGU|BULAN&bulan=YYYY-MM → tabel status per hari × jam pelajaran
kehadiranRouter.get("/harian", validate(idMuridParams, "params"), validate(kehadiranHarianQuery, "query"), asyncHandler(controller.harian));
// GET /semester → rekap per bulan selama semester aktif
kehadiranRouter.get("/semester", validate(idMuridParams, "params"), asyncHandler(controller.semester));
