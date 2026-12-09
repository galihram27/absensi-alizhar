import type { RequestHandler } from "express";
import { adalahProduksi } from "../lib/env.js";

/**
 * Header keamanan dasar untuk semua respons API (pengganti ringan library helmet).
 * Content-Security-Policy sengaja tidak dipasang di sini: halaman web disajikan oleh Vercel/nginx,
 * sedangkan respons API berupa JSON dan lampiran PDF/gambar yang dibuka langsung di browser.
 */
export const headerKeamanan: RequestHandler = (_req, res, next) => {
  // Browser tidak boleh menebak tipe file (mencegah lampiran dijalankan sebagai HTML/skrip).
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Respons API tidak boleh ditampilkan di dalam iframe situs lain (clickjacking).
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  // Respons hanya boleh dimuat oleh situs yang sama (lampiran tidak bisa disematkan situs lain).
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  if (adalahProduksi) {
    // Produksi selalu HTTPS: browser diminta tidak pernah memakai HTTP lagi selama 180 hari.
    res.setHeader("Strict-Transport-Security", "max-age=15552000");
  }
  next();
};
