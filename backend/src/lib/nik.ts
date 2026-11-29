/** NIK = tepat 16 digit angka. Dipakai untuk membedakan login orang tua dari username guru/admin. */
export function adalahFormatNik(nilai: string): boolean {
  return /^\d{16}$/.test(nilai);
}

/** Samarkan NIK untuk ditampilkan: 3171000000000001 → 3171********0001. */
export function samarkanNik(nik: string): string {
  if (nik.length < 8) return "*".repeat(nik.length);
  return `${nik.slice(0, 4)}${"*".repeat(nik.length - 8)}${nik.slice(-4)}`;
}
