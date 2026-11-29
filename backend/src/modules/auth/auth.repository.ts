import { prisma } from "../../lib/prisma.js";

const pilihAkunLogin = {
  id: true,
  username: true,
  passwordHash: true,
  role: true,
  status: true,
} as const;

/** Akun orang tua berdasarkan NIK (null bila NIK tidak ada atau belum punya akun). */
export async function cariAkunDenganNik(nik: string) {
  const ortu = await prisma.orangTua.findUnique({ where: { nik }, select: { akun: { select: pilihAkunLogin } } });
  return ortu?.akun ?? null;
}

/** Akun guru/admin berdasarkan username (tidak peka huruf besar/kecil). */
export async function cariAkunDenganUsername(username: string) {
  return prisma.akun.findFirst({
    where: { username: { equals: username, mode: "insensitive" }, role: { in: ["GURU", "ADMIN"] } },
    select: pilihAkunLogin,
  });
}

export async function cariAkunDenganId(id: number) {
  return prisma.akun.findUnique({ where: { id }, select: pilihAkunLogin });
}

/** Data profil lengkap untuk /api/auth/me (tanpa password_hash dan tanpa NIK). */
export async function ambilProfil(id: number) {
  return prisma.akun.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      role: true,
      status: true,
      harusGantiPassword: true,
      admin: { select: { nama: true } },
      guru: {
        select: {
          nama: true,
          nip: true,
          jadwal: { select: { mapel: { select: { namaMapel: true } } } },
          jadwalPiket: { select: { hari: true } },
          kelasWali: { select: { namaKelas: true }, orderBy: { namaKelas: "asc" } },
        },
      },
      orangTua: {
        select: {
          nama: true,
          anak: {
            select: { murid: { select: { id: true, nama: true, aktif: true, kelas: { select: { namaKelas: true } } } } },
            orderBy: { idMurid: "asc" },
          },
        },
      },
    },
  });
}

export async function perbaruiTerakhirLogin(id: number, waktu: Date) {
  await prisma.akun.update({ where: { id }, data: { terakhirLogin: waktu } });
}

export async function perbaruiPassword(id: number, passwordHash: string) {
  await prisma.akun.update({ where: { id }, data: { passwordHash, harusGantiPassword: false } });
}

export async function guruPunyaJadwalPiket(idAkun: number): Promise<boolean> {
  const jumlah = await prisma.jadwalPiket.count({ where: { guru: { idAkun } } });
  return jumlah > 0;
}
