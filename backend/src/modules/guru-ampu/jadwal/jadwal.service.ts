import { tanggalHariIni } from "../../../lib/waktu.js";
import { idGuruDariAkun, rekapPekanBerjalan, ringkasanSesi, sesiPekanBerjalan, type SesiGuru } from "../guru-ampu.bersama.js";
import type { FilterJadwal } from "./jadwal.schema.js";

export async function ambilJadwal(idAkun: number, filter: FilterJadwal, sekarang: Date = new Date()) {
  const idGuru = await idGuruDariAkun(idAkun);
  const hariIni = tanggalHariIni(sekarang);

  const [sesiPekan, rekapPekan] = await Promise.all([sesiPekanBerjalan(idGuru, sekarang), rekapPekanBerjalan(idGuru, sekarang)]);
  const sesiHariIni = sesiPekan.filter((s) => s.tanggal === hariIni);

  return {
    tanggal: hariIni,
    agendaHariIni: ringkasanSesi(sesiHariIni),
    siswaTerjadwal: {
      ...siswaDiSesi(sesiHariIni),
      rataRataKehadiran: rekapPekan.persenHadir,
    },
    // Pilihan dropdown diambil dari seluruh jadwal agar tidak ikut menyempit saat filter dipakai.
    opsiKelas: opsiUnik(sesiPekan.map((s) => s.kelas)),
    opsiMapel: opsiUnik(sesiPekan.map((s) => s.mapel)),
    sesi: sesiPekan.filter((s) => cocokFilter(s, filter)),
  };
}

function cocokFilter(sesi: SesiGuru, filter: FilterJadwal): boolean {
  if (filter.hari && sesi.hari !== filter.hari) return false;
  if (filter.idKelas && sesi.kelas.id !== filter.idKelas) return false;
  if (filter.idMapel && sesi.mapel.id !== filter.idMapel) return false;
  return true;
}

/** "88 Siswa (3 Rombel)": siswa dari rombel-rombel yang dijadwalkan hari ini (rombel sama dihitung sekali). */
function siswaDiSesi(sesi: SesiGuru[]) {
  const siswaPerKelas = new Map(sesi.map((s) => [s.kelas.id, s.jumlahSiswa]));
  const jumlahSiswa = [...siswaPerKelas.values()].reduce((jumlah, n) => jumlah + n, 0);
  return { jumlahSiswa, jumlahRombel: siswaPerKelas.size };
}

function opsiUnik(daftar: { id: number; nama: string }[]) {
  const unik = new Map(daftar.map((o) => [o.id, o.nama]));
  return [...unik.entries()].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
