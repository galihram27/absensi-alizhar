import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { idMuridParams } from "../orang-tua.schema.js";
import * as controller from "./kehadiran.controller.js";
import { kehadiranQuery } from "./kehadiran.schema.js";

// Dipasang di /api/orang-tua/anak/:idMurid/kehadiran
export const kehadiranRouter = Router({ mergeParams: true });

// GET ?tanggal=YYYY-MM-DD (bawaan hari ini)
kehadiranRouter.get("/", validate(idMuridParams, "params"), validate(kehadiranQuery, "query"), asyncHandler(controller.ambil));
