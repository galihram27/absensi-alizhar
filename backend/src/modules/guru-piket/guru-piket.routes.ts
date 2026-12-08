import { Router } from "express";
import { catatRouter } from "./catat/catat.routes.js";
import { dashboardRouter } from "./dashboard/dashboard.routes.js";
import { riwayatRouter } from "./riwayat/riwayat.routes.js";

// Gabungan semua router Guru Piket, dipasang di /api/piket.
// Proteksi (requireAuth + requireRole('GURU') + requireGuruPiket) sudah dipasang di app.ts.
export const guruPiketRouter = Router();

guruPiketRouter.use("/dashboard", dashboardRouter);
guruPiketRouter.use("/riwayat", riwayatRouter);
guruPiketRouter.use("/", catatRouter); // /murid/cari dan /keterlambatan/*
