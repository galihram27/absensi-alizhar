import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { uploadLampiran } from "../../../middleware/uploadLampiran.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./pengajuan-izin.controller.js";
import { ajukanIzinBody, daftarIzinQuery } from "./pengajuan-izin.schema.js";

// Dipasang di /api/orang-tua/izin
export const pengajuanIzinRouter = Router();

// GET ?idMurid= → riwayat pengajuan anak itu + regulasi
pengajuanIzinRouter.get("/", validate(daftarIzinQuery, "query"), asyncHandler(controller.daftar));
// POST multipart/form-data: idMurid, jenis, tanggalMulai, tanggalSelesai, alasan, lampiran (opsional)
pengajuanIzinRouter.post("/", uploadLampiran, validate(ajukanIzinBody), asyncHandler(controller.ajukan));
