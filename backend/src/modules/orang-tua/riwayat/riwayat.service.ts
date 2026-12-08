import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { tanggalHariIni } from "../../../lib/waktu.js";
import { presensiHarian, profilAnak, rekapBulan } from "../orang-tua.bersama.js";

/** Riwayat satu bulan (bawaan bulan berjalan). Filter status & pencarian dilakukan di browser (maks ±23 hari). */
export async function daftar(idAkun: number, idMurid: number, bulan: string | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const bulanDipilih = bulan ?? tanggalHariIni(sekarang).slice(0, 7);
  const rekap = await rekapBulan(anak, bulanDipilih);
  return { murid: profilAnak(anak), bulan: bulanDipilih, ringkasan: rekap.ringkasan, hari: rekap.hari };
}

/** Panel "Rincian Jam Pelajaran Harian" untuk satu tanggal. */
export async function rincian(idAkun: number, idMurid: number, tanggal: string, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  return presensiHarian(anak, tanggal, sekarang);
}
