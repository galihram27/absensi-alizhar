import { Router } from "express";
import { dashboardRouter } from "./dashboard/dashboard.routes.js";
import { jadwalRouter } from "./jadwal/jadwal.routes.js";

// Gabungan semua router Guru Ampu, dipasang di /api/guru.
// Proteksi (requireAuth + requireRole('GURU')) sudah dipasang di app.ts.
export const guruAmpuRouter = Router();

guruAmpuRouter.use("/dashboard", dashboardRouter);
guruAmpuRouter.use("/jadwal", jadwalRouter);
