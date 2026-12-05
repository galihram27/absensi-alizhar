import type { StatusPelajaran } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { ambilJadwalMilikGuru } from "../../../lib/kepemilikan.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { persenHadir } from "../../../lib/statusKehadiran.js";
import { formatTanggalIndonesia, hariDariTanggal, jamDariKolomTime, keTanggalDb } from "../../../lib/waktu.js";
import { idGuruDariAkun } from "../guru-ampu.bersama.js";
import * as repoGuru from "../guru-ampu.repository.js";
import type { FilterSesi } from "./riwayat.schema.js";
import * as repo from "./riwayat.repository.js";

type BarisRekap = Awaited<ReturnType<typeof repo.rekapPerSesi>>[number];

const LABEL_STATUS: Record<StatusPelajaran, string> = { HADIR: "Hadir", IZIN: "Izin", SAKIT: "Sakit", ALFA: "Alfa" };

function keSesiRiwayat(baris: BarisRekap) {
  const tanggal = baris.tanggal.toISOString().slice(0, 10);
  return {
    idJadwal: baris.id_jadwal,
    tanggal,
    hari: hariDariTanggal(tanggal),
    jamKeMulai: baris.jam_ke_mulai,
    jamKeSelesai: baris.jam_ke_selesai,
    jamMulai: jamDariKolomTime(baris.jam_mulai),
    jamSelesai: jamDariKolomTime(baris.jam_selesai),
    namaKelas: baris.nama_kelas,
    namaMapel: baris.nama_mapel,
    total: baris.total,
    hadir: baris.hadir,
    izin: baris.izin,
    sakit: baris.sakit,
    alfa: baris.alfa,
    persenHadir: persenHadir(baris.hadir, baris.total),
  };
}

/** Rombel yang diajar guru, untuk dropdown filter Kelas. */
async function opsiKelasGuru(idGuru: number) {
  const jadwal = await repoGuru.jadwalGuru(idGuru);
  const unik = new Map(jadwal.map((j) => [j.kelas.id, j.kelas.namaKelas]));
  return [...unik.entries()].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

export async function daftar(idAkun: number, filter: FilterSesi, page: number, limit: number) {
  const idGuru = await idGuruDariAkun(idAkun);
  const [baris, total, opsiKelas] = await Promise.all([
    repo.rekapPerSesi(idGuru, filter, keSkipTake(page, limit)),
    repo.hitungSesi(idGuru, filter),
    opsiKelasGuru(idGuru),
  ]);
  return { data: baris.map(keSesiRiwayat), total, page, limit, opsiKelas };
}

/** Daftar murid & status presensi satu sesi (dialog "Detail"). */
export async function detail(idAkun: number, idJadwal: number, tanggal: string) {
  const idGuru = await idGuruDariAkun(idAkun);
  const jadwal = await ambilJadwalMilikGuru(idGuru, idJadwal);
  const presensi = await repo.presensiSesi(idJadwal, keTanggalDb(tanggal));
  if (presensi.length === 0) throw new AppError(404, "Belum ada presensi untuk sesi ini.");

  const jumlah = (status: StatusPelajaran) => presensi.filter((p) => p.status === status).length;
  return {
    sesi: {
      idJadwal,
      tanggal,
      hari: jadwal.hari,
      jamKeMulai: jadwal.jamKeMulai,
      jamKeSelesai: jadwal.jamKeSelesai,
      jamMulai: jamDariKolomTime(jadwal.jamMulai),
      jamSelesai: jamDariKolomTime(jadwal.jamSelesai),
      namaKelas: jadwal.kelas.namaKelas,
      namaMapel: jadwal.mapel.namaMapel,
    },
    rekap: {
      total: presensi.length,
      hadir: jumlah("HADIR"),
      izin: jumlah("IZIN"),
      sakit: jumlah("SAKIT"),
      alfa: jumlah("ALFA"),
      persenHadir: persenHadir(jumlah("HADIR"), presensi.length),
    },
    murid: presensi.map((p) => ({
      idMurid: p.murid.id,
      nis: p.murid.nis,
      nama: p.murid.nama,
      jenisKelamin: p.murid.jenisKelamin,
      status: p.status,
    })),
  };
}

function teksPersen(persen: number | null): string {
  return persen === null ? "-" : `${persen.toLocaleString("id-ID")}%`;
}

/** "Ekspor Rekap Excel" / "Unduh PDF": semua sesi sesuai filter aktif. */
export async function ekspor(idAkun: number, filter: FilterSesi, format: FormatEkspor) {
  const idGuru = await idGuruDariAkun(idAkun);
  const semua = (await repo.rekapPerSesi(idGuru, filter)).map(keSesiRiwayat);
  const opsiKelas = await opsiKelasGuru(idGuru);
  const namaKelas = opsiKelas.find((k) => k.id === filter.idKelas)?.nama;

  return buatBerkasLaporan({
    format,
    judul: "Riwayat Absensi Pelajaran",
    keterangan: `Periode ${formatTanggalIndonesia(filter.dari)} – ${formatTanggalIndonesia(filter.sampai)} • ${namaKelas ? `Kelas ${namaKelas}` : "Semua Kelas"}`,
    namaSheet: "Riwayat Absensi",
    namaFileDasar: `Riwayat-Absensi-${filter.dari}_${filter.sampai}`,
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Tanggal", kunci: "tanggal", lebar: 14 },
      { judul: "Jam", kunci: "jam", lebar: 14 },
      { judul: "Jam Ke", kunci: "jamKe", lebar: 8 },
      { judul: "Kelas", kunci: "kelas", lebar: 8 },
      { judul: "Mata Pelajaran", kunci: "mapel", lebar: 22 },
      { judul: "Hadir", kunci: "hadir", lebar: 8, rataKanan: true },
      { judul: "Izin", kunci: "izin", lebar: 8, rataKanan: true },
      { judul: "Sakit", kunci: "sakit", lebar: 8, rataKanan: true },
      { judul: "Alfa", kunci: "alfa", lebar: 8, rataKanan: true },
      { judul: "% Hadir", kunci: "persen", lebar: 9, rataKanan: true },
    ],
    baris: semua.map((s, i) => ({
      no: i + 1,
      tanggal: formatTanggalIndonesia(s.tanggal),
      jam: `${s.jamMulai}–${s.jamSelesai}`,
      jamKe: `${s.jamKeMulai}–${s.jamKeSelesai}`,
      kelas: s.namaKelas,
      mapel: s.namaMapel,
      hadir: s.hadir,
      izin: s.izin,
      sakit: s.sakit,
      alfa: s.alfa,
      persen: teksPersen(s.persenHadir),
    })),
  });
}

/** Ikon cetak di baris riwayat: daftar presensi satu sesi. */
export async function eksporSesi(idAkun: number, idJadwal: number, tanggal: string, format: FormatEkspor) {
  const { sesi, rekap, murid } = await detail(idAkun, idJadwal, tanggal);
  return buatBerkasLaporan({
    format,
    judul: `Presensi ${sesi.namaMapel} • Kelas ${sesi.namaKelas}`,
    keterangan:
      `${formatTanggalIndonesia(tanggal)} • ${sesi.jamMulai}–${sesi.jamSelesai} WIB (Jam ${sesi.jamKeMulai}–${sesi.jamKeSelesai}) • ` +
      `Hadir ${rekap.hadir}, Izin ${rekap.izin}, Sakit ${rekap.sakit}, Alfa ${rekap.alfa}`,
    namaSheet: `Presensi ${sesi.namaKelas}`,
    namaFileDasar: `Presensi-${sesi.namaKelas}-${tanggal}-Jam${sesi.jamKeMulai}`,
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "NIS", kunci: "nis", lebar: 14 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 34 },
      { judul: "Status", kunci: "status", lebar: 10 },
    ],
    baris: murid.map((m, i) => ({ no: i + 1, nis: m.nis, nama: m.nama, status: LABEL_STATUS[m.status] })),
  });
}
