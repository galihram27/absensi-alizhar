/**
 * Seed PRODUKSI (server sekolah). Berbeda dengan seed.ts, file ini TIDAK menghapus data apa pun dan
 * tidak membuat data contoh. Yang dibuat hanya:
 *   1. tahun ajaran aktif, dan
 *   2. satu akun admin (wajib ganti password saat login pertama).
 * Data induk (guru, kelas, murid, mapel, ruang) masuk lewat menu Sinkronisasi di panel admin.
 *
 * Aman dijalankan ulang:
 *   - tahun ajaran yang sama diperbarui tanggalnya dan dijadikan satu-satunya yang aktif;
 *   - bila username admin sudah ada, akunnya tidak diubah (password tidak ditimpa).
 *
 * Variabel lingkungan (lihat .env.produksi.example di akar proyek):
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_NAMA (opsional),
 *   TAHUN_AJARAN (mis. 2026/2027), SEMESTER (GANJIL | GENAP),
 *   TANGGAL_MULAI_SEMESTER, TANGGAL_SELESAI_SEMESTER (YYYY-MM-DD).
 */
import { PrismaClient, type Semester } from "@prisma/client";
import { hashPassword } from "../src/lib/password.js";
import { keTanggalDb } from "../src/lib/waktu.js";

const prisma = new PrismaClient();

function wajib(nama: string): string {
  const nilai = process.env[nama]?.trim();
  if (!nilai) throw new Error(`Variabel ${nama} wajib diisi.`);
  return nilai;
}

function bacaTanggal(nama: string): string {
  const nilai = wajib(nama);
  // Format YYYY-MM-DD, mis. 2026-07-13.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) throw new Error(`${nama} harus berformat YYYY-MM-DD.`);
  return nilai;
}

function bacaKonfigurasi() {
  const username = wajib("ADMIN_USERNAME").toLowerCase();
  const password = wajib("ADMIN_PASSWORD");
  const semester = wajib("SEMESTER").toUpperCase();
  const tahunAjaran = wajib("TAHUN_AJARAN");

  // Login membaca 16 digit angka sebagai NIK orang tua, jadi username admin tidak boleh berbentuk itu.
  if (/^\d{16}$/.test(username)) throw new Error("ADMIN_USERNAME tidak boleh berupa 16 digit angka.");
  if (password.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter.");
  if (semester !== "GANJIL" && semester !== "GENAP") throw new Error("SEMESTER harus GANJIL atau GENAP.");
  if (!/^\d{4}\/\d{4}$/.test(tahunAjaran)) throw new Error("TAHUN_AJARAN harus berformat 2026/2027.");

  const tanggalMulai = bacaTanggal("TANGGAL_MULAI_SEMESTER");
  const tanggalSelesai = bacaTanggal("TANGGAL_SELESAI_SEMESTER");
  if (tanggalSelesai <= tanggalMulai) throw new Error("TANGGAL_SELESAI_SEMESTER harus setelah TANGGAL_MULAI_SEMESTER.");

  return {
    admin: { username, password, nama: process.env.ADMIN_NAMA?.trim() || "Administrator" },
    tahunAjaran: { nama: tahunAjaran, semester: semester as Semester, tanggalMulai, tanggalSelesai },
  };
}

async function siapkanTahunAjaran(ta: ReturnType<typeof bacaKonfigurasi>["tahunAjaran"]) {
  const tanggal = { tanggalMulai: keTanggalDb(ta.tanggalMulai), tanggalSelesai: keTanggalDb(ta.tanggalSelesai) };
  // Tepat satu tahun ajaran aktif: matikan yang lain, lalu buat/perbarui yang diminta.
  await prisma.$transaction([
    prisma.tahunAjaran.updateMany({ data: { aktif: false } }),
    prisma.tahunAjaran.upsert({
      where: { nama_semester: { nama: ta.nama, semester: ta.semester } },
      create: { nama: ta.nama, semester: ta.semester, ...tanggal, aktif: true },
      update: { ...tanggal, aktif: true },
    }),
  ]);
  console.log(`Tahun ajaran aktif: ${ta.nama} ${ta.semester} (${ta.tanggalMulai} s.d. ${ta.tanggalSelesai}).`);
}

async function siapkanAdmin(admin: ReturnType<typeof bacaKonfigurasi>["admin"]) {
  const sudahAda = await prisma.akun.findUnique({ where: { username: admin.username } });
  if (sudahAda) {
    console.log(`Akun "${admin.username}" sudah ada — tidak diubah.`);
    return;
  }
  await prisma.akun.create({
    data: {
      username: admin.username,
      passwordHash: await hashPassword(admin.password),
      role: "ADMIN",
      harusGantiPassword: true,
      admin: { create: { nama: admin.nama } },
    },
  });
  console.log(`Akun admin "${admin.username}" dibuat. Password wajib diganti saat login pertama.`);
}

async function main() {
  const konfigurasi = bacaKonfigurasi();
  await siapkanTahunAjaran(konfigurasi.tahunAjaran);
  await siapkanAdmin(konfigurasi.admin);
  console.log("Seed produksi selesai. Lanjutkan dengan Sinkronisasi Data dari panel admin.");
}

main()
  .catch((err: unknown) => {
    console.error("Seed produksi gagal:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
