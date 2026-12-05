import { tanggalHariIni } from "../../../lib/waktu.js";
import * as repo from "../guru-ampu.repository.js";
import { idGuruDariAkun, rekapPekanBerjalan, ringkasanSesi, sesiPekanBerjalan } from "../guru-ampu.bersama.js";

export async function ambilDashboard(idAkun: number, sekarang: Date = new Date()) {
  const idGuru = await idGuruDariAkun(idAkun);
  const hariIni = tanggalHariIni(sekarang);

  const [sesiPekan, rekapPekan] = await Promise.all([sesiPekanBerjalan(idGuru, sekarang), rekapPekanBerjalan(idGuru, sekarang)]);
  const sesiHariIni = sesiPekan.filter((s) => s.tanggal === hariIni);

  // "Absensi Belum Diisi": sesi hari ini yang sudah dimulai tetapi belum ada record presensinya.
  const belumDiisi = sesiHariIni
    .filter((s) => s.status === "BELUM_DIABSEN")
    .map((s) => ({ idJadwal: s.idJadwal, namaKelas: s.kelas.nama, sesiKe: s.sesiKe }));

  return {
    tanggal: hariIni,
    ringkasanHariIni: ringkasanSesi(sesiHariIni),
    kelasDiampu: await kelasDiampu(idGuru),
    absensiBelumDiisi: belumDiisi,
    sesiHariIni,
    rekapPekan,
  };
}

/** Rombel yang diajar guru (dari seluruh jadwal mingguannya) dan total siswa aktifnya. */
async function kelasDiampu(idGuru: number) {
  const jadwal = await repo.jadwalGuru(idGuru);
  const kelasUnik = new Map(jadwal.map((j) => [j.kelas.id, j.kelas.namaKelas]));
  const jumlahSiswa = await repo.jumlahSiswaAktifPerKelas([...kelasUnik.keys()]);

  const daftar = [...kelasUnik.entries()]
    .map(([id, nama]) => ({ id, nama }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const totalSiswa = jumlahSiswa.reduce((jumlah, baris) => jumlah + baris._count._all, 0);

  return { jumlahRombel: daftar.length, daftar, jumlahSiswa: totalSiswa };
}
