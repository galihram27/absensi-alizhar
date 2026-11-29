import { Router } from "express";
import { asyncHandler } from "../../lib/asyncHandler.js";
import * as dashboardController from "./dashboard.controller.js";

// Semua endpoint /api/admin/* (sudah dilindungi requireAuth + requireRole('ADMIN') di app.ts).
export const adminRouter = Router();

adminRouter.get("/dashboard", asyncHandler(dashboardController.ambil));
