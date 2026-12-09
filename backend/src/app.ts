import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./lib/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { headerKeamanan } from "./middleware/headerKeamanan.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { requireGuruPiket, requireRole } from "./middleware/requireRole.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { buatAuthRouter } from "./modules/auth/auth.routes.js";
import { guruAmpuRouter } from "./modules/guru-ampu/guru-ampu.routes.js";
import { laporanRouter } from "./modules/laporan/laporan.routes.js";
import { guruPiketRouter } from "./modules/guru-piket/guru-piket.routes.js";
import { orangTuaRouter } from "./modules/orang-tua/orang-tua.routes.js";
import { buatUmumRouter } from "./modules/umum/umum.routes.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", env.TRUST_PROXY);
  app.disable("x-powered-by"); // jangan beri tahu penyerang bahwa server memakai Express

  app.use(headerKeamanan);

  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(cookieParser());
  // Batas ukuran body JSON; unggahan lampiran (multipart) dibatasi terpisah di uploadLampiran (5 MB).
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", buatAuthRouter());
  app.use("/api", buatUmumRouter());
  app.use("/api/admin/laporan", requireAuth, requireRole("ADMIN"), laporanRouter);
  app.use("/api/admin", requireAuth, requireRole("ADMIN"), adminRouter);
  app.use("/api/guru", requireAuth, requireRole("GURU"), guruAmpuRouter);
  app.use("/api/piket", requireAuth, requireRole("GURU"), requireGuruPiket, guruPiketRouter);
  app.use("/api/orang-tua", requireAuth, requireRole("ORANG_TUA"), orangTuaRouter);

  app.use("/api", notFoundHandler);
  app.use(errorHandler);

  return app;
}
