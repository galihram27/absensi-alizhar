import type { RequestHandler } from "express";
import type { ZodType } from "zod";

type Bagian = "body" | "query" | "params";

/** Validasi req[bagian] dengan skema zod; hasil parse (sudah dibersihkan) menggantikan nilai asli. */
export function validate(skema: ZodType, bagian: Bagian = "body"): RequestHandler {
  return (req, res, next) => {
    const hasil = skema.safeParse(req[bagian]);
    if (!hasil.success) {
      const pertama = hasil.error.issues[0];
      res.status(400).json({
        message: pertama?.message ?? "Data tidak valid.",
        errors: hasil.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      });
      return;
    }
    // Express 5: req.query hanya getter, jadi didefinisikan ulang.
    Object.defineProperty(req, bagian, { value: hasil.data, writable: true, configurable: true });
    next();
  };
}
