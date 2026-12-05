import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./absensi.controller.js";
import { ambilAbsensiQuery, idJadwalParams, simpanAbsensiBody } from "./absensi.schema.js";

// Dipasang di /api/guru/absensi
export const absensiRouter = Router();

// GET /api/guru/absensi/:idJadwal?tanggal=  → daftar murid + status tersimpan/prefill izin
absensiRouter.get("/:idJadwal", validate(idJadwalParams, "params"), validate(ambilAbsensiQuery, "query"), asyncHandler(controller.ambil));

// PUT /api/guru/absensi/:idJadwal  { tanggal, entri: [{ idMurid, status }] }
absensiRouter.put("/:idJadwal", validate(idJadwalParams, "params"), validate(simpanAbsensiBody), asyncHandler(controller.simpan));
