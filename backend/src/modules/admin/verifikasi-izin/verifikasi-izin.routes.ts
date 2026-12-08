import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { verifikasiIzinBody } from "../../umum/izin.schema.js";
import { idParams } from "../../umum/umum.schema.js";
import * as controller from "./verifikasi-izin.controller.js";
import { daftarIzinAdminQuery } from "./verifikasi-izin.schema.js";

// Dipasang di /api/admin/izin
export const verifikasiIzinRouter = Router();

// GET ?status=&search=&idKelas=&page=&limit=
verifikasiIzinRouter.get("/", validate(daftarIzinAdminQuery, "query"), asyncHandler(controller.daftar));
// PATCH /:id { status, catatan } — hanya untuk rombel tanpa wali kelas berakun aktif
verifikasiIzinRouter.patch("/:id", validate(idParams, "params"), validate(verifikasiIzinBody), asyncHandler(controller.verifikasi));
