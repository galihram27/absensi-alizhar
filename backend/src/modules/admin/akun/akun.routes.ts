import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./akun.controller.js";
import { buatAkunBody, daftarAkunQuery, idParams, kandidatQuery, ubahAkunBody } from "./akun.schema.js";

// Dipasang di /api/admin/akun
export const akunRouter = Router();

akunRouter.get("/", validate(daftarAkunQuery, "query"), asyncHandler(controller.daftar));
akunRouter.post("/", validate(buatAkunBody), asyncHandler(controller.buat));
// Harus sebelum "/:id" agar "kandidat" tidak dibaca sebagai id.
akunRouter.get("/kandidat", validate(kandidatQuery, "query"), asyncHandler(controller.kandidat));
akunRouter.get("/:id", validate(idParams, "params"), asyncHandler(controller.detail));
akunRouter.patch("/:id", validate(idParams, "params"), validate(ubahAkunBody), asyncHandler(controller.ubah));
akunRouter.post("/:id/reset-password", validate(idParams, "params"), asyncHandler(controller.resetPassword));
akunRouter.delete("/:id", validate(idParams, "params"), asyncHandler(controller.hapus));
