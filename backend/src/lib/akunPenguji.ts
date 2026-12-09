import { AppError } from "./AppError.js";
import { modeDemoAktif } from "./jamPelajaran.js";

/**
 * Akun penguji di server demo (dibuat oleh seed). Semua penguji memakai akun yang sama, jadi bila satu
 * penguji mereset password, menonaktifkan, mengganti username/NIK, atau menghapus akun ini, penguji lain
 * langsung tidak bisa login. Karena itu, saat MODE_DEMO aktif, akun-akun ini dikunci dari perubahan tersebut.
 */
export const USERNAME_ADMIN_DEMO = "demo.admin";
export const USERNAME_GURU_DEMO = "demo.piket";
export const NIK_ORANG_TUA_DEMO = "3171000000000999";

const PESAN_AKUN_PENGUJI = "Akun penguji tidak bisa diubah di server demo.";

export function adalahAkunPenguji(akun: { username?: string | null; nik?: string | null }): boolean {
  const username = akun.username?.toLowerCase();
  const usernamePenguji = username === USERNAME_ADMIN_DEMO || username === USERNAME_GURU_DEMO;
  const nikPenguji = akun.nik === NIK_ORANG_TUA_DEMO;
  return usernamePenguji || nikPenguji;
}

/** Dipanggil service sebelum mengubah login/status akun; hanya berlaku di server demo. */
export function pastikanBukanAkunPenguji(akun: { username?: string | null; nik?: string | null }) {
  if (modeDemoAktif() && adalahAkunPenguji(akun)) throw new AppError(403, PESAN_AKUN_PENGUJI);
}
