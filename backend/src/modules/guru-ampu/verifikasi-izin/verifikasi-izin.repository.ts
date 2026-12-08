import { prisma } from "../../../lib/prisma.js";

/** Rombel yang diwalikan guru ini. */
export function kelasPerwalian(idGuru: number) {
  return prisma.kelas.findMany({ where: { idWaliKelas: idGuru }, orderBy: { namaKelas: "asc" }, select: { namaKelas: true } });
}
