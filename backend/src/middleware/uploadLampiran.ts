import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { open, unlink } from "node:fs/promises";
import path from "node:path";
import type { RequestHandler } from "express";
import multer from "multer";
import { AppError } from "../lib/AppError.js";

// Lampiran pengajuan izin: PDF/JPG/PNG maks 5 MB, disimpan dengan nama acak di uploads/izin
// (di luar folder yang disajikan publik; hanya bisa diunduh lewat GET /api/izin/:id/lampiran).
export const FOLDER_LAMPIRAN_IZIN = path.resolve(process.cwd(), "uploads", "izin");
export const UKURAN_MAKS_LAMPIRAN = 5 * 1024 * 1024;

const EKSTENSI_PER_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

/**
 * Tanda awal isi file ("magic bytes"). MIME dari browser bisa dipalsukan,
 * jadi isi file dicek lagi setelah diterima.
 */
const TANDA_AWAL_FILE: Record<string, number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46], // %PDF
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
};

mkdirSync(FOLDER_LAMPIRAN_IZIN, { recursive: true });

const unggah = multer({
  storage: multer.diskStorage({
    destination: FOLDER_LAMPIRAN_IZIN,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${EKSTENSI_PER_MIME[file.mimetype] ?? ""}`),
  }),
  limits: { fileSize: UKURAN_MAKS_LAMPIRAN, files: 1, fields: 10 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in EKSTENSI_PER_MIME) cb(null, true);
    else cb(new AppError(400, "Lampiran harus berupa file PDF, JPG, atau PNG."));
  },
}).single("lampiran");

async function isiSesuaiTipe(lokasi: string, mime: string): Promise<boolean> {
  const tanda = TANDA_AWAL_FILE[mime];
  if (!tanda) return false;
  const berkas = await open(lokasi, "r");
  try {
    const { buffer } = await berkas.read(Buffer.alloc(tanda.length), 0, tanda.length, 0);
    return tanda.every((b, i) => buffer[i] === b);
  } finally {
    await berkas.close();
  }
}

export async function hapusBerkas(lokasi: string) {
  await unlink(lokasi).catch(() => undefined);
}

/**
 * Terima satu file di field "lampiran" (opsional).
 * Bila permintaan akhirnya gagal (validasi/aturan bisnis), file yang sudah tersimpan dihapus lagi.
 */
export const uploadLampiran: RequestHandler = (req, res, next) => {
  unggah(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const pesan = err.code === "LIMIT_FILE_SIZE" ? "Ukuran lampiran maksimal 5 MB." : "Unggahan lampiran tidak valid.";
      next(new AppError(400, pesan));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    const file = req.file;
    if (!file) {
      next();
      return;
    }
    res.on("finish", () => {
      if (res.statusCode >= 400) void hapusBerkas(file.path);
    });
    isiSesuaiTipe(file.path, file.mimetype)
      .then((cocok) => next(cocok ? undefined : new AppError(400, "Isi lampiran tidak sesuai dengan tipe file PDF/JPG/PNG.")))
      .catch(next);
  });
};
