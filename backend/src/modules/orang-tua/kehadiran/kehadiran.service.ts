import { BATAS_MASUK, DURASI_PEMBINAAN_MENIT } from "../../../lib/jamPelajaran.js";
import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { tanggalHariIni } from "../../../lib/waktu.js";
import { presensiHarian, profilAnak } from "../orang-tua.bersama.js";

/** Halaman Kehadiran & Presensi: presensi per jam pelajaran + log gerbang pada satu tanggal (bawaan hari ini). */
export async function ambil(idAkun: number, idMurid: number, tanggal: string | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const hari = await presensiHarian(anak, tanggal ?? tanggalHariIni(sekarang), sekarang);
  return {
    murid: profilAnak(anak),
    batasMasuk: BATAS_MASUK,
    durasiPembinaanMenit: DURASI_PEMBINAAN_MENIT,
    ...hari,
  };
}
