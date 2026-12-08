import * as repo from "../orang-tua.repository.js";

/** Anak-anak yang terhubung ke orang tua yang login (pemilih anak & kartu murid). */
export async function daftar(idAkun: number) {
  const relasi = await repo.daftarAnak(idAkun);
  return relasi.map(({ murid }) => ({
    id: murid.id,
    nis: murid.nis,
    nama: murid.nama,
    kelas: murid.kelas.namaKelas,
    waliKelas: murid.kelas.waliKelas?.nama ?? null,
    aktif: murid.aktif,
  }));
}
