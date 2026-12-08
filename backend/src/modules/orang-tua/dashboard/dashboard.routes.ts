import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import { validate } from "../../../middleware/validate.js";
import { idMuridParams } from "../orang-tua.schema.js";
import * as controller from "./dashboard.controller.js";

// Dipasang di /api/orang-tua/anak/:idMurid/dashboard (mergeParams agar :idMurid terbaca)
export const dashboardRouter = Router({ mergeParams: true });

dashboardRouter.get("/", validate(idMuridParams, "params"), asyncHandler(controller.ambil));
