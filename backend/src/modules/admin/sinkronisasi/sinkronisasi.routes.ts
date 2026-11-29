import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import * as controller from "./sinkronisasi.controller.js";
import { logSyncQuery } from "./sinkronisasi.schema.js";

// Dipasang di /api/admin/sync
export const sinkronisasiRouter = Router();

sinkronisasiRouter.post("/", asyncHandler(controller.jalankan));
sinkronisasiRouter.get("/logs", validate(logSyncQuery, "query"), asyncHandler(controller.daftarLog));
