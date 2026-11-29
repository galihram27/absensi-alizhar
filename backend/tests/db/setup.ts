// Muat backend/.env untuk test yang butuh database.
try {
  process.loadEnvFile(".env");
} catch {
  // .env tidak ada: pakai environment yang sudah di-set (mis. CI).
}
