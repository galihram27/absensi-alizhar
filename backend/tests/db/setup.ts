// Muat backend/.env untuk test yang butuh database.
try {
  process.loadEnvFile(".env");
} catch {
  // .env tidak ada: pakai environment yang sudah di-set (mis. CI).
}

// Test menguji aturan asli, padahal .env lokal bisa berisi MODE_DEMO=true (uji manual mode demo).
// Diisi "false" (bukan dihapus) karena Prisma Client membaca .env lagi saat dimuat, tetapi tidak menimpa
// variabel yang sudah ada. tests/db/mode-demo.test.ts menyalakannya sendiri per test.
process.env.MODE_DEMO = "false";
