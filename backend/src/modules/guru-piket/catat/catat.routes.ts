import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./catat.controller.js";
import { cariMuridQuery, catatKeterlambatanBody, idKeterlambatanParams } from "./catat.schema.js";

// Dipasang di /api/piket (fitur Catat Keterlambatan)
export const catatRouter = Router();

// GET /api/piket/murid/cari?q=  → autocomplete nama/NIS + akumulasi bulan ini
catatRouter.get("/murid/cari", validate(cariMuridQuery, "query"), asyncHandler(controller.cariMurid));
// GET /api/piket/keterlambatan/hari-ini  → antrean pencatatan & pembinaan hari ini
catatRouter.get("/keterlambatan/hari-ini", asyncHandler(controller.hariIni));
// POST /api/piket/keterlambatan  { idMurid, catatan? }  (jam tiba = jam server)
catatRouter.post("/keterlambatan", validate(catatKeterlambatanBody), asyncHandler(controller.catat));
// PATCH /api/piket/keterlambatan/:id/selesai  → tombol "Selesai"
catatRouter.patch("/keterlambatan/:id/selesai", validate(idKeterlambatanParams, "params"), asyncHandler(controller.selesaikan));
