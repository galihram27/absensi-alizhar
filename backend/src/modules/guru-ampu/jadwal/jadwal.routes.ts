import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./jadwal.controller.js";
import { filterJadwalQuery } from "./jadwal.schema.js";

// Dipasang di /api/guru/jadwal
export const jadwalRouter = Router();

// GET /api/guru/jadwal?hari=&idKelas=&idMapel=
jadwalRouter.get("/", validate(filterJadwalQuery, "query"), asyncHandler(controller.ambil));
