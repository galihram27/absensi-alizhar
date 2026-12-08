import { BATAS_MASUK } from "../../../lib/jamPelajaran.js";
import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { tindakLanjutKeterlambatan } from "../../../lib/statusKehadiran.js";
import { tanggalHariIni } from "../../../lib/waktu.js";
import { presensiHarian, profilAnak, rekapBulan } from "../orang-tua.bersama.js";

/** Dashboard: status hari ini per jam pelajaran, ringkasan bulan berjalan, dan keterlambatan bulan ini. */
export async function ambil(idAkun: number, idMurid: number, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const tanggal = tanggalHariIni(sekarang);
  const bulan = tanggal.slice(0, 7);
  const [hariIni, rekap] = await Promise.all([presensiHarian(anak, tanggal, sekarang), rekapBulan(anak, bulan)]);

  return {
    murid: profilAnak(anak),
    hariIni,
    bulan,
    ringkasanBulan: rekap.ringkasan,
    keterlambatan: {
      jumlahBulanIni: rekap.jumlahTerlambat,
      tindakLanjut: tindakLanjutKeterlambatan(rekap.jumlahTerlambat),
      batasMasuk: BATAS_MASUK,
    },
  };
}
