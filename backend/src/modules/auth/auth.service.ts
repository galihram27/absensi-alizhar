import type { Role } from "@prisma/client";
import bcrypt from "bcrypt";
import { AppError } from "../../lib/AppError.js";
import { adalahFormatNik } from "../../lib/nik.js";
import { modeDemoAktif } from "../../lib/jamPelajaran.js";
import { buatToken } from "../../lib/token.js";
import { hariDariTanggal, tanggalHariIni } from "../../lib/waktu.js";
import { catatAktivitas } from "../umum/log-aktivitas.repository.js";
import * as repo from "./auth.repository.js";
import type { GantiPasswordInput, LoginInput } from "./auth.schema.js";

const PESAN_LOGIN_GAGAL = "Username/NIK atau password salah.";
const PESAN_NONAKTIF = "Akun Anda dinonaktifkan. Hubungi admin sekolah.";
const BCRYPT_ROUNDS = 10;

// Hash palsu agar waktu respons sama ketika akun tidak ditemukan (mencegah tebak-tebakan akun).
const HASH_PALSU = bcrypt.hashSync("password-palsu-untuk-penyamaan-waktu", BCRYPT_ROUNDS);

export type Profil = {
  id: number;
  username: string | null;
  nama: string;
  role: Role;
  harusGantiPassword: boolean;
  isGuruPiket: boolean;
  isGuruPiketHariIni: boolean;
  isWaliKelas: boolean;
  /** Server uji coba: frontend menampilkan banner "Mode Demo". */
  modeDemo: boolean;
  guru?: { nip: string | null; mapel: string[]; kelasWali: string[] };
  anak?: { id: number; nama: string; kelas: string; aktif: boolean }[];
};

export async function login(input: LoginInput, sekarang: Date = new Date()) {
  const identifier = input.identifier.trim();
  const akun = adalahFormatNik(identifier)
    ? await repo.cariAkunDenganNik(identifier)
    : await repo.cariAkunDenganUsername(identifier);

  const cocok = await bcrypt.compare(input.password, akun?.passwordHash ?? HASH_PALSU);
  // NIK hanya untuk orang tua; username hanya untuk guru/admin (dijamin query repository).
  if (!akun || !cocok || (adalahFormatNik(identifier) && akun.role !== "ORANG_TUA")) {
    throw new AppError(401, PESAN_LOGIN_GAGAL);
  }
  // Status dicek setelah password benar, supaya status akun tidak bocor ke orang lain.
  if (akun.status === "NONAKTIF") throw new AppError(403, PESAN_NONAKTIF);

  await repo.perbaruiTerakhirLogin(akun.id, sekarang);
  const profil = await ambilProfil(akun.id, sekarang);
  await catatAktivitas({
    idAkun: akun.id,
    jenis: "LOGIN",
    deskripsi: `Login ${labelRole(akun.role)} ${profil.nama}`,
    entitas: "akun",
    idEntitas: akun.id,
  });

  const token = buatToken({ sub: akun.id, role: akun.role }, input.ingatPerangkat);
  return { token, profil };
}

/** Dipakai requireAuth: akun harus masih ada dan aktif. */
export async function validasiSesi(idAkun: number): Promise<{ id: number; role: Role }> {
  const akun = await repo.cariAkunDenganId(idAkun);
  if (!akun) throw new AppError(401, "Sesi tidak valid. Silakan login kembali.");
  if (akun.status === "NONAKTIF") throw new AppError(403, PESAN_NONAKTIF);
  return { id: akun.id, role: akun.role };
}

export async function ambilProfil(idAkun: number, sekarang: Date = new Date()): Promise<Profil> {
  const data = await repo.ambilProfil(idAkun);
  if (!data) throw new AppError(401, "Sesi tidak valid. Silakan login kembali.");

  const hariIni = hariDariTanggal(tanggalHariIni(sekarang));
  const hariPiket = data.guru?.jadwalPiket.map((p) => p.hari) ?? [];
  const kelasWali = data.guru?.kelasWali.map((k) => k.namaKelas) ?? [];

  const profil: Profil = {
    id: data.id,
    username: data.username,
    nama: data.admin?.nama ?? data.guru?.nama ?? data.orangTua?.nama ?? data.username ?? "Pengguna",
    role: data.role,
    // Di server demo ganti password dimatikan, jadi jangan paksa pengguna ke halaman itu.
    harusGantiPassword: data.harusGantiPassword && !modeDemoAktif(),
    isGuruPiket: hariPiket.length > 0,
    isGuruPiketHariIni: modeDemoAktif() ? hariPiket.length > 0 : hariIni !== null && hariPiket.includes(hariIni),
    isWaliKelas: kelasWali.length > 0,
    modeDemo: modeDemoAktif(),
  };
  if (data.guru) {
    const mapel = [...new Set(data.guru.jadwal.map((j) => j.mapel.namaMapel))].sort((a, b) => a.localeCompare(b, "id"));
    profil.guru = { nip: data.guru.nip, mapel, kelasWali };
  }
  if (data.orangTua) {
    profil.anak = data.orangTua.anak.map(({ murid }) => ({
      id: murid.id,
      nama: murid.nama,
      kelas: murid.kelas.namaKelas,
      aktif: murid.aktif,
    }));
  }
  return profil;
}

export async function gantiPassword(idAkun: number, input: GantiPasswordInput) {
  // Akun demo dipakai bersama banyak penguji; satu orang mengganti password akan mengunci yang lain.
  if (modeDemoAktif()) throw new AppError(403, "Ganti password dinonaktifkan pada server demo.");
  const akun = await repo.cariAkunDenganId(idAkun);
  if (!akun) throw new AppError(401, "Sesi tidak valid. Silakan login kembali.");
  const cocok = await bcrypt.compare(input.passwordLama, akun.passwordHash);
  if (!cocok) throw new AppError(400, "Password lama salah.");

  await repo.perbaruiPassword(idAkun, await bcrypt.hash(input.passwordBaru, BCRYPT_ROUNDS));
  await catatAktivitas({
    idAkun,
    jenis: "UBAH_AKUN",
    deskripsi: "Mengganti password sendiri",
    entitas: "akun",
    idEntitas: idAkun,
  });
}

export async function adalahGuruPiket(idAkun: number): Promise<boolean> {
  return repo.guruPunyaJadwalPiket(idAkun);
}

function labelRole(role: Role): string {
  return role === "ADMIN" ? "admin" : role === "GURU" ? "guru" : "orang tua";
}
