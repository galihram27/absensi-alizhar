import type { Prisma } from "@prisma/client";
import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { AMBANG_ARAHAN_BK, AMBANG_PANGGILAN_ORTU, DURASI_PEMBINAAN_MENIT } from "../../../lib/jamPelajaran.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import type { StatusPembinaan, TindakLanjut } from "../../../lib/statusKehadiran.js";
import { formatTanggalIndonesia, keTanggalDb, rentangBulan, tanggalHariIni } from "../../../lib/waktu.js";
import { keDaftarTampilan } from "../guru-piket.bersama.js";
import * as repoPiket from "../guru-piket.repository.js";
import type { FilterData } from "./riwayat.schema.js";
import * as repo from "./riwayat.repository.js";

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const LABEL_PEMBINAAN: Record<StatusPembinaan, string> = {
  SEDANG: "Sedang Pembinaan",
  SELESAI_MANUAL: "Selesai (disubmit piket)",
  SELESAI_OTOMATIS: "Selesai (otomatis)",
};

const LABEL_TINDAK_LANJUT: Record<TindakLanjut, string> = { ARAHAN_BK: "Arahan BK", PANGGILAN_ORTU: "Panggilan Orang Tua" };

function bulanDipilih(filter: FilterData, sekarang: Date) {
  return filter.bulan ?? tanggalHariIni(sekarang).slice(0, 7);
}

/** "2026-11" → "November 2026" */
function namaBulan(bulan: string) {
  const [tahun, nomor] = bulan.split("-");
  return `${NAMA_BULAN[Number(nomor) - 1]} ${tahun}`;
}

function rentangDb(bulan: string) {
  const { dari, sampai } = rentangBulan(bulan);
  return { gte: keTanggalDb(dari), lte: keTanggalDb(sampai) };
}

/**
 * Kondisi pencarian riwayat. Status pembinaan diterjemahkan ke kondisi kolom dengan aturan yang sama
 * dengan statusPembinaan() di lib/statusKehadiran.ts: masih berjalan = belum diselesaikan & belum lewat durasi.
 */
async function kondisi(filter: FilterData, sekarang: Date): Promise<Prisma.AbsensiHarianWhereInput> {
  const tanggal = rentangDb(bulanDipilih(filter, sekarang));
  const where: Prisma.AbsensiHarianWhereInput = { tanggal };

  const murid: Prisma.MuridWhereInput = {};
  if (filter.idKelas) murid.idKelas = filter.idKelas;
  if (filter.search) murid.OR = [{ nama: { contains: filter.search, mode: "insensitive" } }, { nis: { contains: filter.search } }];
  where.murid = murid;

  const mulaiSetelah = new Date(sekarang.getTime() - DURASI_PEMBINAAN_MENIT * 60_000);
  if (filter.status === "SEDANG") {
    where.pembinaanDiselesaikanPada = null;
    where.pembinaanMulai = { gt: mulaiSetelah };
  }
  if (filter.status === "SELESAI") {
    where.OR = [{ pembinaanDiselesaikanPada: { not: null } }, { pembinaanMulai: { lte: mulaiSetelah } }];
  }
  if (filter.status === "ARAHAN_BK" || filter.status === "PANGGILAN_ORTU") {
    const minimal = filter.status === "ARAHAN_BK" ? AMBANG_ARAHAN_BK : AMBANG_PANGGILAN_ORTU;
    where.idMurid = { in: await repo.muridDenganAkumulasiMinimal(tanggal.gte, tanggal.lte, minimal) };
  }
  return where;
}

/** KPI bulan terpilih (tidak terpengaruh pencarian, kelas, atau tab status). */
async function ringkasanBulan(bulan: string, sekarang: Date) {
  const tanggal = rentangDb(bulan);
  const mulaiSetelah = new Date(sekarang.getTime() - DURASI_PEMBINAAN_MENIT * 60_000);
  const [totalCatatan, akumulasi, sedangPembinaan, perluTindakLanjut] = await Promise.all([
    repoPiket.hitungKeterlambatan({ tanggal }),
    repoPiket.akumulasiPerMurid(tanggal.gte, tanggal.lte),
    repo.hitungSedangPembinaan(tanggal.gte, tanggal.lte, mulaiSetelah),
    repo.muridDenganAkumulasiMinimal(tanggal.gte, tanggal.lte, AMBANG_ARAHAN_BK),
  ]);
  return {
    totalCatatan,
    jumlahSiswa: akumulasi.size,
    sedangPembinaan,
    pembinaanSelesai: totalCatatan - sedangPembinaan,
    perluTindakLanjut: perluTindakLanjut.length,
  };
}

export async function daftar(filter: FilterData, page: number, limit: number, sekarang: Date = new Date()) {
  const bulan = bulanDipilih(filter, sekarang);
  const where = await kondisi(filter, sekarang);
  const [baris, total, ringkasan, kelas] = await Promise.all([
    repoPiket.daftarKeterlambatan(where, keSkipTake(page, limit)),
    repoPiket.hitungKeterlambatan(where),
    ringkasanBulan(bulan, sekarang),
    repo.semuaKelas(),
  ]);
  const opsiKelas = kelas.map((k) => ({ id: k.id, nama: k.namaKelas }));
  return {
    bulan,
    ringkasan,
    opsiKelas,
    ambang: { arahanBk: AMBANG_ARAHAN_BK, panggilanOrtu: AMBANG_PANGGILAN_ORTU },
    durasiPembinaanMenit: DURASI_PEMBINAAN_MENIT,
    data: await keDaftarTampilan(baris, sekarang), total, page, limit };
}

export async function ekspor(filter: FilterData, format: FormatEkspor, sekarang: Date = new Date()) {
  const bulan = bulanDipilih(filter, sekarang);
  const baris = await repoPiket.daftarKeterlambatan(await kondisi(filter, sekarang));
  const daftar = await keDaftarTampilan(baris, sekarang);

  return buatBerkasLaporan({
    format,
    judul: "Riwayat Keterlambatan & Pembinaan Siswa",
    keterangan: `Bulan ${namaBulan(bulan)}`,
    namaSheet: `Keterlambatan ${bulan}`,
    namaFileDasar: `Riwayat-Keterlambatan-${bulan}`,
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Tanggal", kunci: "tanggal", lebar: 13 },
      { judul: "Jam Tiba", kunci: "jam", lebar: 9 },
      { judul: "NIS", kunci: "nis", lebar: 12 },
      { judul: "Nama Siswa", kunci: "nama", lebar: 26 },
      { judul: "Kelas", kunci: "kelas", lebar: 7 },
      { judul: "Akumulasi", kunci: "akumulasi", lebar: 10, rataKanan: true },
      { judul: "Pembinaan", kunci: "pembinaan", lebar: 22 },
      { judul: "Tindak Lanjut", kunci: "tindakLanjut", lebar: 19 },
      { judul: "Guru Piket", kunci: "guruPiket", lebar: 22 },
    ],
    baris: daftar.map((d, i) => ({
      no: i + 1,
      tanggal: formatTanggalIndonesia(d.tanggal),
      jam: d.jamDatang,
      nis: d.nis,
      nama: d.nama,
      kelas: d.kelas,
      akumulasi: `${d.akumulasiBulanIni}×`,
      pembinaan: LABEL_PEMBINAAN[d.statusPembinaan],
      tindakLanjut: d.tindakLanjut ? LABEL_TINDAK_LANJUT[d.tindakLanjut] : "-",
      guruPiket: d.guruPiket,
    })),
  });
}
