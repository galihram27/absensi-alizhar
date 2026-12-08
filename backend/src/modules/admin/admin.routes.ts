import { Router } from "express";
import { akunRouter } from "./akun/akun.routes.js";
import { dashboardRouter } from "./dashboard/dashboard.routes.js";
import { dataSekolahRouter } from "./data-sekolah/data-sekolah.routes.js";
import { orangTuaRouter } from "./orang-tua/orang-tua.routes.js";
import { verifikasiIzinRouter } from "./verifikasi-izin/verifikasi-izin.routes.js";
import { sinkronisasiRouter } from "./sinkronisasi/sinkronisasi.routes.js";

// Gabungan semua router admin, dipasang di /api/admin.
// Proteksi (requireAuth + requireRole('ADMIN')) sudah dipasang di app.ts.
// Daftar endpoint tiap fitur ada di file *.routes.ts masing-masing subfolder.
export const adminRouter = Router();

adminRouter.use("/dashboard", dashboardRouter);
adminRouter.use("/sync", sinkronisasiRouter);
adminRouter.use("/orang-tua", orangTuaRouter);
adminRouter.use("/akun", akunRouter);
adminRouter.use("/izin", verifikasiIzinRouter);
adminRouter.use("/", dataSekolahRouter);
