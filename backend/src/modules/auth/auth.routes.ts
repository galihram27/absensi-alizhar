import { Router } from "express";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { buatRateLimitLogin } from "../../middleware/rateLimit.js";
import { requireAuth } from "../../middleware/requireAuth.js";
import { validate } from "../../middleware/validate.js";
import * as authController from "./auth.controller.js";
import { gantiPasswordSchema, loginSchema } from "./auth.schema.js";

export function buatAuthRouter() {
  const router = Router();
  router.post("/login", buatRateLimitLogin(), validate(loginSchema), asyncHandler(authController.login));
  router.post("/logout", authController.logout);
  router.get("/me", requireAuth, asyncHandler(authController.me));
  router.post("/change-password", requireAuth, validate(gantiPasswordSchema), asyncHandler(authController.gantiPassword));
  return router;
}
