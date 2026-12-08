import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import * as controller from "./dashboard.controller.js";

// Dipasang di /api/piket/dashboard
export const dashboardRouter = Router();

dashboardRouter.get("/", asyncHandler(controller.ambil));
