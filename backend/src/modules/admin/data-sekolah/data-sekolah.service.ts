import { AppError } from "../../../lib/AppError.js";
import { buatExcel } from "../../../lib/ekspor.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { tanggalHariIni } from "../../../lib/waktu.js";
import * as repo from "./data-sekolah.repository.js";
import type { FilterMurid } from "./data-sekolah.repository.js";

const LABEL_JENIS_KELAMIN = { LAKI_LAKI: "Laki-laki", PEREMPUAN: "Perempuan" } as const;

/** "8B" → "B" */
function hurufRombel(namaKelas: string, tingkat: number): string {
  return namaKelas.slice(String(tingkat).length);
}

export async function daftarKelas(tingkat?: number) {
  const [kelas, jumlah] = await Promise.all([repo.daftarKelas(tingkat), repo.hitungMuridPerKelas()]);

  return kelas.map((k) => {
    const jumlahSemua = jumlah.semua.find((j) => j.idKelas === k.id)?._count._all ?? 0;
    const jumlahAktif = jumlah.aktif.find((j) => j.idKelas === k.id)?._count._all ?? 0;
    const persenAktif = jumlahSemua === 0 ? 0 : Math.round((jumlahAktif / jumlahSemua) * 100);

    return {
      id: k.id,
      namaKelas: k.namaKelas,
      tingkat: k.tingkat,
      rombel: hurufRombel(k.namaKelas, k.tingkat),
      waliKelas: k.waliKelas?.nama ?? null,
      jumlahSiswaAktif: jumlahAktif,
      jumlahSiswa: jumlahSemua,
      persenAktif,
    };
  });
}

async function ambilKelasAtau404(idKelas: number) {
  const kelas = await repo.cariKelas(idKelas);
  if (!kelas) throw new AppError(404, "Kelas tidak ditemukan.");
  return kelas;
}

export async function daftarMurid(idKelas: number, filter: FilterMurid, page: number, limit: number) {
  const kelas = await ambilKelasAtau404(idKelas);
  const [murid, total] = await Promise.all([
    repo.daftarMurid(idKelas, filter, keSkipTake(page, limit)),
    repo.hitungMurid(idKelas, filter),
  ]);

  return {
    kelas: { id: kelas.id, namaKelas: kelas.namaKelas, waliKelas: kelas.waliKelas?.nama ?? null },
    data: murid,
    total,
    page,
    limit,
  };
}

/** File Excel daftar siswa satu rombel, mengikuti filter yang sedang aktif di layar. */
export async function eksporMurid(idKelas: number, filter: FilterMurid, sekarang: Date = new Date()) {
  const kelas = await ambilKelasAtau404(idKelas);
  const murid = await repo.daftarMurid(idKelas, filter);
  const waliKelas = kelas.waliKelas?.nama ?? "-";
  const tanggal = tanggalHariIni(sekarang);

  const isi = await buatExcel({
    namaSheet: `Kelas ${kelas.namaKelas}`,
    judul: `Daftar Siswa Kelas ${kelas.namaKelas} - SMP Islam Al-Izhar Pondok Labu (${tanggal})`,
    kolom: [
      { judul: "No", kunci: "no", lebar: 6 },
      { judul: "NIS", kunci: "nis", lebar: 14 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 32 },
      { judul: "Jenis Kelamin", kunci: "jenisKelamin", lebar: 15 },
      { judul: "Kelas", kunci: "kelas", lebar: 8 },
      { judul: "Wali Kelas", kunci: "waliKelas", lebar: 30 },
      { judul: "Status", kunci: "status", lebar: 11 },
    ],
    baris: murid.map((m, i) => ({
      no: i + 1,
      nis: m.nis,
      nama: m.nama,
      jenisKelamin: m.jenisKelamin ? LABEL_JENIS_KELAMIN[m.jenisKelamin] : "-",
      kelas: kelas.namaKelas,
      waliKelas,
      status: m.aktif ? "Aktif" : "Nonaktif",
    })),
  });

  return { isi, namaFile: `Daftar-Siswa-${kelas.namaKelas}-${tanggal}.xlsx` };
}

export async function detailMurid(id: number) {
  const murid = await repo.detailMurid(id);
  if (!murid) throw new AppError(404, "Siswa tidak ditemukan.");

  return {
    id: murid.id,
    nis: murid.nis,
    nama: murid.nama,
    jenisKelamin: murid.jenisKelamin,
    aktif: murid.aktif,
    kelas: murid.kelas.namaKelas,
    waliKelas: murid.kelas.waliKelas?.nama ?? null,
    orangTua: murid.orangTua.map((relasi) => ({
      id: relasi.orangTua.id,
      nama: relasi.orangTua.nama,
      hubungan: relasi.hubungan,
      noHp: relasi.orangTua.noHp,
      email: relasi.orangTua.email,
    })),
  };
}

export async function cariMurid(teks: string) {
  const hasil = await repo.cariMurid(teks);
  return hasil.map((m) => ({
    id: m.id,
    nis: m.nis,
    nama: m.nama,
    jenisKelamin: m.jenisKelamin,
    kelas: m.kelas.namaKelas,
    waliKelas: m.kelas.waliKelas?.nama ?? null,
  }));
}

export async function daftarGuru(filter: { search: string; tanpaAkun: boolean }) {
  return repo.daftarGuru(filter);
}
