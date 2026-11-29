import { Router } from "express";
import { aktivitasRouter } from "./aktivitas/aktivitas.routes.js";
import { izinRouter } from "./izin/izin.routes.js";
import { kehadiranRouter } from "./kehadiran/kehadiran.routes.js";
import { keterlambatanRouter } from "./keterlambatan/keterlambatan.routes.js";

// Gabungan router laporan, dipasang di /api/admin/laporan (khusus ADMIN, lihat app.ts).
export const laporanRouter = Router();

laporanRouter.use("/kehadiran", kehadiranRouter);
laporanRouter.use("/keterlambatan", keterlambatanRouter);
laporanRouter.use("/aktivitas", aktivitasRouter);
laporanRouter.use("/izin", izinRouter);
