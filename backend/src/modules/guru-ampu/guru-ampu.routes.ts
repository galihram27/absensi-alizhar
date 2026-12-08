import { Router } from "express";
import { absensiRouter } from "./absensi/absensi.routes.js";
import { dashboardRouter } from "./dashboard/dashboard.routes.js";
import { jadwalRouter } from "./jadwal/jadwal.routes.js";
import { verifikasiIzinRouter } from "./verifikasi-izin/verifikasi-izin.routes.js";
import { riwayatRouter } from "./riwayat/riwayat.routes.js";

// Gabungan semua router Guru Ampu, dipasang di /api/guru.
// Proteksi (requireAuth + requireRole('GURU')) sudah dipasang di app.ts.
export const guruAmpuRouter = Router();

guruAmpuRouter.use("/dashboard", dashboardRouter);
guruAmpuRouter.use("/jadwal", jadwalRouter);
guruAmpuRouter.use("/absensi", absensiRouter);
guruAmpuRouter.use("/riwayat", riwayatRouter);
guruAmpuRouter.use("/izin", verifikasiIzinRouter);
