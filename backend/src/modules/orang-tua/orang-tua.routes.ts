import { Router } from "express";
import { aktivitasRouter } from "./aktivitas/aktivitas.routes.js";
import { anakRouter } from "./anak/anak.routes.js";
import { dashboardRouter } from "./dashboard/dashboard.routes.js";
import { pengajuanIzinRouter } from "./pengajuan-izin/pengajuan-izin.routes.js";
import { kehadiranRouter } from "./kehadiran/kehadiran.routes.js";
import { riwayatRouter } from "./riwayat/riwayat.routes.js";

// Semua endpoint /api/orang-tua/* (requireAuth + requireRole('ORANG_TUA')).
// Setiap endpoint yang menerima idMurid mengecek kepemilikan lewat lib/kepemilikan.ts.
export const orangTuaRouter = Router();

orangTuaRouter.use("/anak/:idMurid/dashboard", dashboardRouter);
orangTuaRouter.use("/anak/:idMurid/kehadiran", kehadiranRouter);
orangTuaRouter.use("/anak/:idMurid/riwayat", riwayatRouter);
orangTuaRouter.use("/anak", anakRouter);
orangTuaRouter.use("/aktivitas", aktivitasRouter);
orangTuaRouter.use("/izin", pengajuanIzinRouter);
