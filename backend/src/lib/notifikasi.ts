import type { JenisNotifikasi } from "@prisma/client";
import { prisma } from "./prisma.js";

// Notifikasi dalam aplikasi (lonceng). Tidak ada WhatsApp/email (PLAN.md Keputusan default #7).

export type DataNotifikasi = {
  idAkun: number;
  idMurid?: number;
  jenis: JenisNotifikasi;
  judul: string;
  pesan: string;
  /** Rute frontend yang dibuka saat notifikasi diklik. */
  tautan?: string;
  /** Bawaan: saat ini. */
  waktu?: Date;
};

export async function kirimNotifikasi(daftar: DataNotifikasi[]) {
  if (daftar.length === 0) return;
  await prisma.notifikasi.createMany({
    data: daftar.map((n) => ({
      idAkun: n.idAkun,
      idMurid: n.idMurid ?? null,
      jenis: n.jenis,
      judul: n.judul.slice(0, 150),
      pesan: n.pesan,
      tautan: n.tautan ?? null,
      waktu: n.waktu ?? new Date(),
    })),
  });
}

/** Akun login orang tua dari murid-murid tertentu (orang tua tanpa akun dilewati). */
export async function akunOrangTuaDariMurid(daftarIdMurid: number[]) {
  const relasi = await prisma.orangTuaMurid.findMany({
    where: { idMurid: { in: daftarIdMurid }, orangTua: { idAkun: { not: null } } },
    select: { idMurid: true, orangTua: { select: { idAkun: true } } },
  });
  return relasi.map((r) => ({ idMurid: r.idMurid, idAkun: r.orangTua.idAkun! }));
}
