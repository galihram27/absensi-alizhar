import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./aktivitas.controller.js";
import { aktivitasQuery } from "./aktivitas.schema.js";

// Dipasang di /api/orang-tua/aktivitas
export const aktivitasRouter = Router();

// GET ?idMurid= → gabungan notifikasi & presensi terbaru anak itu
aktivitasRouter.get("/", validate(aktivitasQuery, "query"), asyncHandler(controller.daftar));
