import { prisma } from "../../lib/prisma.js";

/** Query bersama modul laporan. */
export async function cariNamaKelas(idKelas: number): Promise<string | null> {
  const kelas = await prisma.kelas.findUnique({ where: { id: idKelas }, select: { namaKelas: true } });
  return kelas?.namaKelas ?? null;
}
