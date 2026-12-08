import { AppError } from "./AppError.js";
import { prisma } from "./prisma.js";

// Pemeriksaan hak akses atas data milik pengguna lain (PLAN.md §4 "Peran & akses").

/**
 * Murid yang terhubung ke akun orang tua yang login, beserta kelas & wali kelasnya.
 * 404 bila murid tidak ada; 403 bila murid bukan anak orang tua ini.
 */
export async function ambilAnakMilikOrangTua(idAkunOrangTua: number, idMurid: number) {
  const murid = await prisma.murid.findUnique({
    where: { id: idMurid },
    select: {
      id: true,
      nis: true,
      nama: true,
      aktif: true,
      kelas: { select: { id: true, namaKelas: true, waliKelas: { select: { nama: true } } } },
      orangTua: { where: { orangTua: { idAkun: idAkunOrangTua } }, select: { idOrangTua: true } },
    },
  });
  if (!murid) throw new AppError(404, "Data siswa tidak ditemukan.");
  if (murid.orangTua.length === 0) throw new AppError(403, "Anda tidak memiliki akses ke data siswa ini.");
  return murid;
}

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
