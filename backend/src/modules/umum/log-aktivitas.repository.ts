import type { JenisAktivitas } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

export type DataAktivitas = {
  idAkun: number | null;
  jenis: JenisAktivitas;
  /** Jangan memuat NIK atau data pribadi lain. */
  deskripsi: string;
  entitas?: string;
  idEntitas?: number;
};

export async function catatAktivitas(data: DataAktivitas) {
  await prisma.logAktivitas.create({
    data: {
      idAkun: data.idAkun,
      jenis: data.jenis,
      deskripsi: data.deskripsi.slice(0, 255),
      entitas: data.entitas ?? null,
      idEntitas: data.idEntitas ?? null,
    },
  });
}
