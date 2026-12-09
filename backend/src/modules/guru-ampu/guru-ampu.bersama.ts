import type { Hari, StatusPelajaran } from "@prisma/client";
import { AppError } from "../../lib/AppError.js";
import { HARI_SEKOLAH, hariJadwal } from "../../lib/jamPelajaran.js";
import { persenHadir, statusSesiGuru, type StatusSesiGuru } from "../../lib/statusKehadiran.js";
import {
  hariDariTanggal,
  jamDariKolomTime,
  keTanggalDb,
  keWaktuJakarta,
  seninPekanItu,
  tambahHari,
  tanggalHariIni,
  tanggalPadaPekan,
} from "../../lib/waktu.js";
import * as repo from "./guru-ampu.repository.js";

// Logika bersama portal Guru Ampu: daftar sesi mengajar pekan berjalan beserta statusnya,
// dan rekap kehadiran pekan ini. Dipakai oleh fitur dashboard dan jadwal.

export type SesiGuru = {
  idJadwal: number;
  hari: Hari;
  tanggal: string;
  /** Urutan sesi guru pada hari itu (1, 2, 3, …) → "SESI 01". */
  sesiKe: number;
  jamKeMulai: number;
  jamKeSelesai: number;
  jamMulai: string;
  jamSelesai: string;
  kelas: { id: number; nama: string };
  mapel: { id: number; nama: string };
  ruang: { nama: string; gedung: string | null };
  jumlahSiswa: number;
  status: StatusSesiGuru;
};

export type RingkasanSesi = { total: number; selesai: number; belumDiabsen: number; menunggu: number };

/** Akun GURU yang tidak terhubung ke data guru (seharusnya tidak terjadi) tidak punya jadwal. */
export async function idGuruDariAkun(idAkun: number): Promise<number> {
  const idGuru = await repo.cariIdGuru(idAkun);
  if (idGuru === null) throw new AppError(403, "Akun ini tidak terhubung dengan data guru.");
  return idGuru;
}

/**
 * Semua sesi mengajar guru pada pekan berjalan (Senin–Minggu yang memuat hari ini),
 * urut per hari lalu jam mulai. Setiap sesi diberi tanggal pada pekan itu dan status presensinya.
 * TODO(desain): di hari Sabtu/Minggu yang tampil tetap pekan yang baru lewat, bukan pekan depan.
 */
export async function sesiPekanBerjalan(idGuru: number, sekarang: Date): Promise<SesiGuru[]> {
  const hariIni = tanggalHariIni(sekarang);
  const senin = seninPekanItu(hariIni);
  const minggu = tambahHari(senin, 6);

  const jadwal = await repo.jadwalGuru(idGuru);
  const daftarIdKelas = [...new Set(jadwal.map((j) => j.kelas.id))];
  const [jumlahSiswa, sudahDiabsen] = await Promise.all([
    repo.jumlahSiswaAktifPerKelas(daftarIdKelas),
    repo.sesiSudahDiabsen(idGuru, keTanggalDb(senin), keTanggalDb(minggu)),
  ]);

  const siswaPerKelas = new Map(jumlahSiswa.map((baris) => [baris.idKelas, baris._count._all]));
  const kunciSudahDiabsen = new Set(sudahDiabsen.map((baris) => kunciSesi(baris.idJadwal, baris.tanggal)));

  const sesi: SesiGuru[] = [];
  for (const hari of HARI_SEKOLAH) {
    const tanggal = tanggalSesiPekan(senin, hari, hariIni);
    const jadwalHariItu = jadwal.filter((j) => j.hari === hari); // sudah urut jam mulai

    jadwalHariItu.forEach((j, indeks) => {
      const jamMulai = jamDariKolomTime(j.jamMulai);
      const diabsen = kunciSudahDiabsen.has(kunciSesi(j.id, keTanggalDb(tanggal)));
      sesi.push({
        idJadwal: j.id,
        hari,
        tanggal,
        sesiKe: indeks + 1,
        jamKeMulai: j.jamKeMulai,
        jamKeSelesai: j.jamKeSelesai,
        jamMulai,
        jamSelesai: jamDariKolomTime(j.jamSelesai),
        kelas: { id: j.kelas.id, nama: j.kelas.namaKelas },
        mapel: { id: j.mapel.id, nama: j.mapel.namaMapel },
        ruang: { nama: j.ruang.namaRuang, gedung: j.ruang.gedung },
        jumlahSiswa: siswaPerKelas.get(j.kelas.id) ?? 0,
        status: statusSesiGuru(diabsen, keWaktuJakarta(tanggal, jamMulai), sekarang),
      });
    });
  }
  return sesi;
}

/**
 * Tanggal sesi untuk `hari` pada pekan itu. Bila hari ini memakai jadwal hari lain
 * (mode demo di akhir pekan memakai jadwal Jumat), sesi hari itu ditempatkan pada hari ini.
 */
function tanggalSesiPekan(senin: string, hari: Hari, hariIni: string): string {
  const hariKalender = hariDariTanggal(hariIni);
  const dipinjamHariIni = hariJadwal(hariKalender) === hari && hariKalender !== hari;
  if (dipinjamHariIni) return hariIni;
  return tanggalPadaPekan(senin, hari);
}

function kunciSesi(idJadwal: number, tanggal: Date) {
  return `${idJadwal}|${tanggal.toISOString().slice(0, 10)}`;
}

export function ringkasanSesi(sesi: SesiGuru[]): RingkasanSesi {
  return {
    total: sesi.length,
    selesai: sesi.filter((s) => s.status === "SELESAI").length,
    belumDiabsen: sesi.filter((s) => s.status === "BELUM_DIABSEN").length,
    menunggu: sesi.filter((s) => s.status === "MENUNGGU").length,
  };
}

export type RekapPekan = {
  persenHadir: number | null;
  hadir: number;
  izinSakit: number;
  alfa: number;
  /** Senin–Jumat; persen null bila belum ada presensi di hari itu. */
  perHari: { hari: Hari; tanggal: string; persenHadir: number | null }[];
};

type JumlahStatus = Record<StatusPelajaran, number>;

function jumlahStatusKosong(): JumlahStatus {
  return { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 };
}

function totalTercatat(jumlah: JumlahStatus) {
  return jumlah.HADIR + jumlah.IZIN + jumlah.SAKIT + jumlah.ALFA;
}

/**
 * Rekap presensi semua sesi yang diampu guru pada pekan berjalan (Senin s.d. hari ini).
 * Dihitung per record absensi (satu murid di satu sesi), sesuai PLAN.md §4 no. 7.
 */
export async function rekapPekanBerjalan(idGuru: number, sekarang: Date): Promise<RekapPekan> {
  const hariIni = tanggalHariIni(sekarang);
  const senin = seninPekanItu(hariIni);
  const baris = await repo.rekapStatusPerTanggal(idGuru, keTanggalDb(senin), keTanggalDb(hariIni));

  const totalPekan = jumlahStatusKosong();
  const perTanggal = new Map<string, JumlahStatus>();
  for (const b of baris) {
    const tanggal = b.tanggal.toISOString().slice(0, 10);
    const jumlahHariItu = perTanggal.get(tanggal) ?? jumlahStatusKosong();
    jumlahHariItu[b.status] += b._count._all;
    perTanggal.set(tanggal, jumlahHariItu);
    totalPekan[b.status] += b._count._all;
  }

  const perHari = HARI_SEKOLAH.map((hari) => {
    const tanggal = tanggalPadaPekan(senin, hari);
    const jumlah = perTanggal.get(tanggal) ?? jumlahStatusKosong();
    return { hari, tanggal, persenHadir: persenHadir(jumlah.HADIR, totalTercatat(jumlah)) };
  });

  return {
    persenHadir: persenHadir(totalPekan.HADIR, totalTercatat(totalPekan)),
    hadir: totalPekan.HADIR,
    izinSakit: totalPekan.IZIN + totalPekan.SAKIT,
    alfa: totalPekan.ALFA,
    perHari,
  };
}
