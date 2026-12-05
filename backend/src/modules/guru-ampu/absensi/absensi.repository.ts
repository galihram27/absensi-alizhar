import type { StatusPelajaran } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";

export async function muridAktifKelas(idKelas: number) {
  return prisma.murid.findMany({
    where: { idKelas, aktif: true },
    orderBy: { nama: "asc" },
    select: { id: true, nis: true, nama: true, jenisKelamin: true },
  });
}

export async function absensiTersimpan(idJadwal: number, tanggal: Date) {
  return prisma.absensiPelajaran.findMany({
    where: { idJadwal, tanggal },
    select: { idMurid: true, status: true, waktuSubmit: true },
  });
}

/** Pengajuan izin yang sudah DISETUJUI dan periodenya mencakup tanggal itu. */
export async function izinDisetujui(daftarIdMurid: number[], tanggal: Date) {
  return prisma.pengajuanIzin.findMany({
    where: {
      idMurid: { in: daftarIdMurid },
      status: "DISETUJUI",
      tanggalMulai: { lte: tanggal },
      tanggalSelesai: { gte: tanggal },
    },
    select: { idMurid: true, jenis: true },
  });
}

/** Simpan presensi semua murid sekaligus; gagal satu → semua dibatalkan. */
export async function simpanAbsensi(data: {
  idJadwal: number;
  tanggal: Date;
  idGuru: number;
  entri: { idMurid: number; status: StatusPelajaran }[];
}) {
  const waktuSubmit = new Date();
  await prisma.$transaction(
    data.entri.map((e) =>
      prisma.absensiPelajaran.upsert({
        where: { idMurid_idJadwal_tanggal: { idMurid: e.idMurid, idJadwal: data.idJadwal, tanggal: data.tanggal } },
        create: {
          idMurid: e.idMurid,
          idJadwal: data.idJadwal,
          tanggal: data.tanggal,
          status: e.status,
          idGuruPencatat: data.idGuru,
          waktuSubmit,
        },
        update: { status: e.status, idGuruPencatat: data.idGuru, waktuSubmit },
      }),
    ),
  );
}

/** Akun login orang tua dari murid-murid tertentu (orang tua tanpa akun dilewati). */
export async function akunOrangTuaMurid(daftarIdMurid: number[]) {
  const relasi = await prisma.orangTuaMurid.findMany({
    where: { idMurid: { in: daftarIdMurid }, orangTua: { idAkun: { not: null } } },
    select: { idMurid: true, orangTua: { select: { idAkun: true } } },
  });
  return relasi.map((r) => ({ idMurid: r.idMurid, idAkun: r.orangTua.idAkun! }));
}

/** Murid yang sudah pernah dikirimi notifikasi Alfa dalam rentang waktu itu. */
export async function muridSudahDinotifAlfa(daftarIdMurid: number[], dari: Date, sebelum: Date) {
  const notifikasi = await prisma.notifikasi.findMany({
    where: { jenis: "ALFA", idMurid: { in: daftarIdMurid }, waktu: { gte: dari, lt: sebelum } },
    distinct: ["idMurid"],
    select: { idMurid: true },
  });
  return notifikasi.map((n) => n.idMurid!);
}
