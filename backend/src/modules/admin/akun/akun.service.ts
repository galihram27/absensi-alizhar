import type { Role } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { pastikanBukanAkunPenguji } from "../../../lib/akunPenguji.js";
import { samarkanNik } from "../../../lib/nik.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { buatPasswordSementara, hashPassword } from "../../../lib/password.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import * as repo from "./akun.repository.js";
import type { BuatAkunBody, UbahAkunBody } from "./akun.schema.js";

type BarisAkun = NonNullable<Awaited<ReturnType<typeof repo.cariById>>>;

const LABEL_ROLE: Record<Role, string> = { ADMIN: "admin", GURU: "guru", ORANG_TUA: "orang tua" };

function namaAkun(akun: BarisAkun): string {
  return akun.admin?.nama ?? akun.guru?.nama ?? akun.orangTua?.nama ?? akun.username ?? "Pengguna";
}

/** Kelas anak tanpa duplikat, mis. ["7A", "8B"]. */
function kelasAnak(akun: BarisAkun): string[] {
  const kelas = akun.orangTua?.anak.map((relasi) => relasi.murid.kelas.namaKelas) ?? [];
  return [...new Set(kelas)].sort();
}

/** Keterangan kecil di bawah nama, mis. "Guru Ampu", "Guru Piket", "Wali Kelas 7A", "Wali Murid 8B". */
function keterangan(akun: BarisAkun): string[] {
  if (akun.role === "ADMIN") return ["Administrator"];

  if (akun.guru) {
    const hasil: string[] = [];
    if (akun.guru._count.jadwal > 0) hasil.push("Guru Ampu");
    if (akun.guru._count.jadwalPiket > 0) hasil.push("Guru Piket");
    for (const k of akun.guru.kelasWali) hasil.push(`Wali Kelas ${k.namaKelas}`);
    return hasil;
  }

  // Mockup menulis "Wali Kelas 8A" untuk orang tua; dipakai "Wali Murid" agar tidak rancu (PLAN.md Pertanyaan Terbuka #8).
  const kelas = kelasAnak(akun);
  return kelas.length > 0 ? [`Wali Murid ${kelas.join(", ")}`] : [];
}

/** Baris kedua di kolom nama: email bila ada; bila tidak, username (guru/admin) atau NIK tersamar (orang tua). */
function identitas(akun: BarisAkun): string {
  const email = akun.guru?.email ?? akun.orangTua?.email;
  if (email) return email;
  if (akun.orangTua) return `NIK ${samarkanNik(akun.orangTua.nik)}`;
  return akun.username ?? "-";
}

function keTampilan(akun: BarisAkun) {
  return {
    id: akun.id,
    role: akun.role,
    status: akun.status,
    username: akun.username,
    nama: namaAkun(akun),
    identitas: identitas(akun),
    keterangan: keterangan(akun),
    nikTersamar: akun.orangTua ? samarkanNik(akun.orangTua.nik) : null,
    terakhirLogin: akun.terakhirLogin,
    harusGantiPassword: akun.harusGantiPassword,
  };
}

async function ambilAtau404(id: number) {
  const akun = await repo.cariById(id);
  if (!akun) throw new AppError(404, "Akun tidak ditemukan.");
  return akun;
}

function pastikanBukanPenguji(akun: BarisAkun) {
  pastikanBukanAkunPenguji({ username: akun.username, nik: akun.orangTua?.nik });
}

async function pastikanUsernameBelumDipakai(username: string, kecualiId?: number) {
  const pemilik = await repo.cariIdDenganUsername(username);
  if (pemilik !== null && pemilik !== kecualiId) throw new AppError(409, `Username "${username}" sudah dipakai.`);
}

/** Admin tidak boleh mengunci dirinya sendiri, dan sekolah harus selalu punya minimal 1 admin aktif. */
async function pastikanBolehDinonaktifkanAtauDihapus(akun: BarisAkun, idAdmin: number, aksi: "menonaktifkan" | "menghapus") {
  if (akun.id === idAdmin) throw new AppError(422, `Anda tidak dapat ${aksi} akun Anda sendiri.`);
  if (akun.role === "ADMIN" && akun.status === "AKTIF") {
    const adminAktif = await repo.hitungAdminAktif();
    if (adminAktif <= 1) throw new AppError(422, `Tidak dapat ${aksi} admin aktif terakhir.`);
  }
}

export async function daftar(filter: repo.FilterAkun, page: number, limit: number) {
  const [baris, total, perRole] = await Promise.all([
    repo.daftar(filter, keSkipTake(page, limit)),
    repo.hitung(filter),
    repo.hitungPerRole(),
  ]);

  const jumlahRole = (role: Role) => perRole.find((r) => r.role === role)?._count._all ?? 0;
  const ringkasan = {
    guru: jumlahRole("GURU"),
    orangTua: jumlahRole("ORANG_TUA"),
    admin: jumlahRole("ADMIN"),
    total: perRole.reduce((jumlah, r) => jumlah + r._count._all, 0),
  };

  return { data: baris.map(keTampilan), total, page, limit, ringkasan };
}

export async function detail(id: number) {
  return keTampilan(await ambilAtau404(id));
}

/** Pilihan guru/orang tua yang belum punya akun untuk form Tambah Akun. */
export async function kandidat(role: "GURU" | "ORANG_TUA", search: string) {
  if (role === "GURU") {
    const guru = await repo.kandidatGuru(search);
    return guru.map((g) => ({ id: g.id, nama: g.nama, keterangan: g.nip ? `NIP ${g.nip}` : (g.email ?? "-") }));
  }
  const ortu = await repo.kandidatOrangTua(search);
  return ortu.map((o) => ({
    id: o.id,
    nama: o.nama,
    keterangan: `NIK ${samarkanNik(o.nik)} • Anak: ${o.anak.map((a) => `${a.murid.nama} (${a.murid.kelas.namaKelas})`).join(", ")}`,
  }));
}

export async function buat(input: BuatAkunBody, idAdmin: number) {
  const passwordSementara = buatPasswordSementara();
  const passwordHash = await hashPassword(passwordSementara);
  let idAkunBaru: number;
  let namaPengguna: string;

  if (input.role === "ADMIN") {
    await pastikanUsernameBelumDipakai(input.username);
    idAkunBaru = (await repo.buatAkunAdmin({ nama: input.nama, username: input.username, passwordHash })).id;
    namaPengguna = input.nama;
  } else if (input.role === "GURU") {
    const guru = await repo.cariGuru(input.idGuru);
    if (!guru || !guru.aktif) throw new AppError(404, "Guru tidak ditemukan atau sudah nonaktif.");
    if (guru.idAkun !== null) throw new AppError(409, "Guru ini sudah memiliki akun.");
    await pastikanUsernameBelumDipakai(input.username);
    idAkunBaru = (await repo.buatAkunGuru({ idGuru: guru.id, username: input.username, passwordHash })).id;
    namaPengguna = guru.nama;
  } else {
    const ortu = await repo.cariOrangTua(input.idOrangTua);
    if (!ortu) throw new AppError(404, "Data orang tua tidak ditemukan.");
    if (ortu.idAkun !== null) throw new AppError(409, "Orang tua ini sudah memiliki akun.");
    if (ortu._count.anak === 0) throw new AppError(422, "Hubungkan orang tua dengan minimal 1 anak sebelum membuat akun.");
    idAkunBaru = (await repo.buatAkunOrangTua({ idOrangTua: ortu.id, passwordHash })).id;
    namaPengguna = ortu.nama;
  }

  await catatAktivitas({
    idAkun: idAdmin,
    jenis: "BUAT_AKUN",
    deskripsi: `Pembuatan akun ${LABEL_ROLE[input.role]} ${namaPengguna}`,
    entitas: "akun",
    idEntitas: idAkunBaru,
  });

  // Password sementara hanya dikirim sekali, untuk disalin admin.
  return { id: idAkunBaru, passwordSementara };
}

export async function ubah(id: number, input: UbahAkunBody, idAdmin: number) {
  const akun = await ambilAtau404(id);
  const perubahan: string[] = [];

  if (input.username !== undefined && input.username !== akun.username) {
    if (akun.role === "ORANG_TUA") throw new AppError(422, "Akun orang tua login memakai NIK dan tidak memiliki username.");
    pastikanBukanPenguji(akun);
    await pastikanUsernameBelumDipakai(input.username, id);
    perubahan.push(`username menjadi ${input.username}`);
  }

  if (input.status !== undefined && input.status !== akun.status) {
    pastikanBukanPenguji(akun);
    if (input.status === "NONAKTIF") await pastikanBolehDinonaktifkanAtauDihapus(akun, idAdmin, "menonaktifkan");
    perubahan.push(input.status === "NONAKTIF" ? "dinonaktifkan" : "diaktifkan");
  }

  if (perubahan.length > 0) {
    await repo.perbarui(id, { username: input.username, status: input.status });
    await catatAktivitas({
      idAkun: idAdmin,
      jenis: "UBAH_AKUN",
      deskripsi: `Akun ${LABEL_ROLE[akun.role]} ${namaAkun(akun)} ${perubahan.join(", ")}`,
      entitas: "akun",
      idEntitas: id,
    });
  }
  return detail(id);
}

export async function resetPassword(id: number, idAdmin: number) {
  const akun = await ambilAtau404(id);
  pastikanBukanPenguji(akun);
  const passwordSementara = buatPasswordSementara();
  await repo.setelPasswordSementara(id, await hashPassword(passwordSementara));
  await catatAktivitas({
    idAkun: idAdmin,
    jenis: "RESET_PASSWORD",
    deskripsi: `Reset password akun ${LABEL_ROLE[akun.role]} ${namaAkun(akun)}`,
    entitas: "akun",
    idEntitas: id,
  });
  return { passwordSementara };
}

export async function hapus(id: number, idAdmin: number) {
  const akun = await ambilAtau404(id);
  pastikanBukanPenguji(akun);
  await pastikanBolehDinonaktifkanAtauDihapus(akun, idAdmin, "menghapus");
  await repo.hapus(id);
  await catatAktivitas({
    idAkun: idAdmin,
    jenis: "HAPUS_AKUN",
    deskripsi: `Penghapusan akun ${LABEL_ROLE[akun.role]} ${namaAkun(akun)}`,
    entitas: "akun",
    idEntitas: id,
  });
}
