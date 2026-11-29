import { randomInt } from "node:crypto";
import bcrypt from "bcrypt";

export const BCRYPT_ROUNDS = 10;
const PANJANG_PASSWORD_SEMENTARA = 12;
// Tanpa huruf/angka yang mudah tertukar saat dibacakan (0/O, 1/l/I).
const KARAKTER = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/** Password acak untuk akun baru / reset password. Ditampilkan sekali ke admin untuk disalin. */
export function buatPasswordSementara(): string {
  let hasil = "";
  for (let i = 0; i < PANJANG_PASSWORD_SEMENTARA; i++) {
    hasil += KARAKTER[randomInt(KARAKTER.length)];
  }
  return hasil;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
