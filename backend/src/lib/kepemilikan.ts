import { AppError } from "./AppError.js";
import { prisma } from "./prisma.js";

// Pemeriksaan hak akses atas data milik pengguna lain (PLAN.md §4 "Peran & akses").

/**
 * Jadwal yang diampu guru beserta kelas, mapel, dan ruangnya.
 * 404 bila jadwal tidak ada; 403 bila jadwal milik guru lain.
 */
export async function ambilJadwalMilikGuru(idGuru: number, idJadwal: number) {
  const jadwal = await prisma.jadwal.findUnique({
    where: { id: idJadwal },
    select: {
      id: true,
      idGuru: true,
      hari: true,
      jamKeMulai: true,
      jamKeSelesai: true,
      jamMulai: true,
      jamSelesai: true,
      kelas: { select: { id: true, namaKelas: true } },
      mapel: { select: { id: true, namaMapel: true } },
      ruang: { select: { namaRuang: true, gedung: true } },
    },
  });
  if (!jadwal) throw new AppError(404, "Jadwal tidak ditemukan.");
  if (jadwal.idGuru !== idGuru) throw new AppError(403, "Anda bukan guru pengampu jadwal ini.");
  return jadwal;
}
