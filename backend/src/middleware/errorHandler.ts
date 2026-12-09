import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../lib/AppError.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan." });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message });
    return;
  }

  // Body melebihi batas express.json() (100 KB): bukan kesalahan server, jadi jangan dijawab 500.
  if (err instanceof Error && "type" in err && err.type === "entity.too.large") {
    res.status(413).json({ message: "Data yang dikirim terlalu besar." });
    return;
  }

  // Body JSON tidak valid dari express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "Format data tidak valid." });
    return;
  }

  // Pengaman terakhir untuk constraint UNIQUE (service biasanya sudah mengecek lebih dulu
  // dengan pesan yang lebih jelas; ini menangani dua permintaan yang masuk bersamaan).
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    res.status(409).json({ message: "Data sudah terdaftar." });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan pada server." });
};
