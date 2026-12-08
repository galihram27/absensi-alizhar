import { Router } from "express";
import { asyncHandler } from "../../../lib/asyncHandler.js";
import * as controller from "./anak.controller.js";

// Dipasang di /api/orang-tua/anak
export const anakRouter = Router();

// GET /api/orang-tua/anak → anak yang terhubung ke akun ini
anakRouter.get("/", asyncHandler(controller.daftar));
