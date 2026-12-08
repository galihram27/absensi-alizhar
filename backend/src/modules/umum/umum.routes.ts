import { Router } from "express";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validate } from "../../middleware/validate.js";
import * as c from "./umum.controller.js";
import { daftarNotifikasiQuery, idParams } from "./umum.schema.js";

/** Endpoint lintas role (dipasang di /api). */
export function buatUmumRouter() {
  const router = Router();
  router.get("/publik/ringkasan", asyncHandler(c.ringkasanPublik));
  router.get("/tahun-ajaran/aktif", requireAuth, asyncHandler(c.tahunAjaranAktif));
  router.get("/waktu", requireAuth, asyncHandler(c.waktuServer));
  router.get("/notifikasi", requireAuth, validate(daftarNotifikasiQuery, "query"), asyncHandler(c.daftarNotifikasi));
  router.patch("/notifikasi/baca-semua", requireAuth, asyncHandler(c.tandaiSemuaDibaca));
  router.patch("/notifikasi/:id/baca", requireAuth, validate(idParams, "params"), asyncHandler(c.tandaiDibaca));
  router.get("/izin/:id/lampiran", requireAuth, validate(idParams, "params"), asyncHandler(c.lampiranIzin));
  return router;
}
