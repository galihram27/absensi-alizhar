import { prisma } from "../../../lib/prisma.js";

export function semuaKelas() {
  return prisma.kelas.findMany({ orderBy: [{ tingkat: "asc" }, { namaKelas: "asc" }], select: { id: true, namaKelas: true } });
}
