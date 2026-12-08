import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { daftarPengajuanQuery, verifikasiIzinBody } from "../../umum/izin.schema.js";
import { idParams } from "../../umum/umum.schema.js";
import * as controller from "./verifikasi-izin.controller.js";

// Dipasang di /api/guru/izin (khusus wali kelas; dicek di service)
export const verifikasiIzinRouter = Router();

// GET ?status=MENUNGGU|DISETUJUI|DITOLAK&page=&limit=
verifikasiIzinRouter.get("/", validate(daftarPengajuanQuery, "query"), asyncHandler(controller.daftar));
// PATCH /:id { status: DISETUJUI|DITOLAK, catatan }
verifikasiIzinRouter.patch("/:id", validate(idParams, "params"), validate(verifikasiIzinBody), asyncHandler(controller.verifikasi));
