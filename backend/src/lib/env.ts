// Konfigurasi dari environment. Nilai default hanya untuk pengembangan lokal & test.
export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: Number(process.env.PORT ?? 4000),
  FRONTEND_URL: process.env.FRONTEND_URL ?? "http://localhost:5173",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "8h",
  // Jumlah proxy di depan server (lokal: 0; Render di belakang rewrite Vercel: 2).
  // Dipakai Express untuk membaca IP asli pengguna dari header X-Forwarded-For (rate limit login).
  TRUST_PROXY: Number(process.env.TRUST_PROXY ?? 0),
  // Kontak pos piket di kartu "Regulasi & Bantuan Piket" halaman Pengajuan Izin (opsional).
  // TODO(desain): kontak resmi sekolah belum dikonfirmasi (PLAN.md Pertanyaan Terbuka #23).
  KONTAK_POS_PIKET: process.env.KONTAK_POS_PIKET ?? "",
  // File JSON data sekolah untuk Sinkronisasi. Kosong = file dummy prisma/data-sinkronisasi.json (hanya
  // di luar produksi; di produksi wajib diisi agar data contoh tidak pernah masuk ke server sekolah).
  FILE_DATA_SINKRONISASI: process.env.FILE_DATA_SINKRONISASI ?? "",
};

export const adalahProduksi = env.NODE_ENV === "production";

/** Rahasia JWT. Wajib diisi kecuali saat test otomatis. */
export function ambilJwtSecret(): string {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (env.NODE_ENV === "test") return "rahasia-khusus-test";
  throw new Error("JWT_SECRET belum diisi di backend/.env");
}
