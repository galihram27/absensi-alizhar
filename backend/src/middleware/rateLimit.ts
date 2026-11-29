import { ipKeyGenerator, rateLimit } from "express-rate-limit";

/**
 * Maks 10 percobaan login GAGAL per 15 menit per kombinasi IP + identifier.
 * Dibuat lewat fungsi supaya setiap instance app (mis. di test) punya penyimpanan sendiri.
 */
export function buatRateLimitLogin() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => {
      const identifier = typeof req.body?.identifier === "string" ? req.body.identifier.trim().toLowerCase() : "";
      return `${ipKeyGenerator(req.ip ?? "")}|${identifier}`;
    },
    handler: (_req, res) => {
      res.status(429).json({ message: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." });
    },
  });
}
