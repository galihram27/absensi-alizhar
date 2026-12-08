import { prisma } from "../../../lib/prisma.js";

/** Murid yang terlambat minimal `minimal` kali di antara dua tanggal (untuk tab Arahan BK / Panggilan Ortu). */
export async function muridDenganAkumulasiMinimal(dari: Date, sampai: Date, minimal: number) {
  const baris = await prisma.absensiHarian.groupBy({
    by: ["idMurid"],
    where: { tanggal: { gte: dari, lte: sampai } },
    having: { idMurid: { _count: { gte: minimal } } },
  });
  return baris.map((b) => b.idMurid);
}

/** Pembinaan yang masih berjalan pada bulan itu: belum diselesaikan & dimulai setelah `mulaiSetelah`. */
export async function hitungSedangPembinaan(dari: Date, sampai: Date, mulaiSetelah: Date) {
  return prisma.absensiHarian.count({
    where: { tanggal: { gte: dari, lte: sampai }, pembinaanDiselesaikanPada: null, pembinaanMulai: { gt: mulaiSetelah } },
  });
}

/** Semua rombel untuk dropdown filter kelas. */
export async function semuaKelas() {
  return prisma.kelas.findMany({ orderBy: { namaKelas: "asc" }, select: { id: true, namaKelas: true } });
}
