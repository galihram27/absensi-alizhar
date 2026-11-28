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

  // Body JSON tidak valid dari express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "Format data tidak valid." });
    return;
  }

  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan pada server." });
};
