import { AppError } from "../../lib/AppError.js";
import { BATAS_MASUK, DURASI_PEMBINAAN_MENIT, modeDemoAktif } from "../../lib/jamPelajaran.js";
import { statusPembinaan, tindakLanjutKeterlambatan } from "../../lib/statusKehadiran.js";
import { hariDariTanggal, jamDariKolomTime, jamSekarang, keTanggalDb, rentangBulan, tanggalHariIni } from "../../lib/waktu.js";
import * as repo from "./guru-piket.repository.js";

// Logika bersama portal Guru Piket: bentuk tampilan satu catatan keterlambatan + akumulasi bulanannya.

type BarisKeterlambatan = Awaited<ReturnType<typeof repo.daftarKeterlambatan>>[number];

export async function guruDariAkun(idAkun: number) {
  const guru = await repo.cariGuru(idAkun);
  if (!guru) throw new AppError(403, "Akun ini tidak terhubung dengan data guru.");
  return guru;
}

/** Rentang tanggal bulan dari tanggal "YYYY-MM-DD" (untuk akumulasi bulanan). */
export function rentangBulanDb(tanggal: string) {
  const { dari, sampai } = rentangBulan(tanggal.slice(0, 7));
  return { dari: keTanggalDb(dari), sampai: keTanggalDb(sampai) };
}

/** Akumulasi keterlambatan per murid pada bulan `tanggal` itu. */
export async function akumulasiBulan(tanggal: string, daftarIdMurid?: number[]) {
  const { dari, sampai } = rentangBulanDb(tanggal);
  return repo.akumulasiPerMurid(dari, sampai, daftarIdMurid);
}

/**
 * Bentuk tampilan satu catatan. `akumulasi` = jumlah keterlambatan murid itu di bulan catatan.
 * `pembinaanBerakhir` dipakai frontend untuk countdown (dengan jam server).
 */
export function keTampilan(baris: BarisKeterlambatan, akumulasi: number, sekarang: Date) {
  const pembinaanBerakhir = new Date(baris.pembinaanMulai.getTime() + DURASI_PEMBINAAN_MENIT * 60_000);
  return {
    id: baris.id,
    idMurid: baris.murid.id,
    nis: baris.murid.nis,
    nama: baris.murid.nama,
    kelas: baris.murid.kelas.namaKelas,
    tingkat: baris.murid.kelas.tingkat,
    tanggal: baris.tanggal.toISOString().slice(0, 10),
    jamDatang: jamDariKolomTime(baris.jamDatang),
    pembinaanMulai: baris.pembinaanMulai,
    pembinaanBerakhir,
    pembinaanDiselesaikanPada: baris.pembinaanDiselesaikanPada,
    statusPembinaan: statusPembinaan(baris.pembinaanMulai, baris.pembinaanDiselesaikanPada, DURASI_PEMBINAAN_MENIT, sekarang),
    akumulasiBulanIni: akumulasi,
    tindakLanjut: tindakLanjutKeterlambatan(akumulasi),
    catatan: baris.catatan,
    guruPiket: baris.guruPiket.nama,
  };
}

export type ItemKeterlambatan = ReturnType<typeof keTampilan>;

/** Ubah daftar baris menjadi tampilan, sekaligus menghitung akumulasi bulanan tiap murid. */
export async function keDaftarTampilan(baris: BarisKeterlambatan[], sekarang: Date): Promise<ItemKeterlambatan[]> {
  if (baris.length === 0) return [];
  // Akumulasi dihitung per bulan catatan (riwayat bisa berisi bulan yang berbeda dari bulan ini).
  const bulanUnik = [...new Set(baris.map((b) => b.tanggal.toISOString().slice(0, 7)))];
  const akumulasiPerBulan = new Map<string, Map<number, number>>();
  for (const bulan of bulanUnik) {
    const idMurid = baris.filter((b) => b.tanggal.toISOString().startsWith(bulan)).map((b) => b.murid.id);
    akumulasiPerBulan.set(bulan, await akumulasiBulan(`${bulan}-01`, idMurid));
  }
  return baris.map((b) => {
    const bulan = b.tanggal.toISOString().slice(0, 7);
    return keTampilan(b, akumulasiPerBulan.get(bulan)?.get(b.murid.id) ?? 1, sekarang);
  });
}

/** Ringkasan antrean: berapa yang masih pembinaan dan yang sudah selesai. */
export function ringkasanAntrean(daftar: ItemKeterlambatan[]) {
  const berjalan = daftar.filter((d) => d.statusPembinaan === "SEDANG").length;
  return { total: daftar.length, berjalan, selesai: daftar.length - berjalan };
}

/**
 * Apakah guru boleh mencatat keterlambatan sekarang. Hasil null = boleh; selain itu alasan penolakannya.
 * Aturan: hanya pada hari piketnya dan setelah batas masuk. Mode demo: boleh kapan saja.
 */
export async function alasanTidakBolehMencatat(idGuru: number, sekarang: Date): Promise<string | null> {
  if (modeDemoAktif()) return null;
  const hari = hariDariTanggal(tanggalHariIni(sekarang));
  const piketHariIni = hari !== null && (await repo.piketPadaHari(idGuru, hari));
  if (!piketHariIni) return "Hari ini bukan jadwal piket Anda. Pencatatan hanya dapat dilakukan pada hari piket.";
  if (jamSekarang(sekarang) <= BATAS_MASUK) return `Keterlambatan baru dapat dicatat setelah pukul ${BATAS_MASUK} WIB.`;
  return null;
}

/** Antrean hari ini: semua siswa terlambat hari ini + ringkasan + izin mencatat bagi guru ini. */
export async function antreanHariIni(idAkun: number, sekarang: Date) {
  const guru = await guruDariAkun(idAkun);
  const tanggal = tanggalHariIni(sekarang);
  const baris = await repo.daftarKeterlambatan({ tanggal: keTanggalDb(tanggal) });
  const daftar = await keDaftarTampilan(baris, sekarang);
  const alasan = await alasanTidakBolehMencatat(guru.id, sekarang);

  return {
    tanggal,
    batasMasuk: BATAS_MASUK,
    durasiPembinaanMenit: DURASI_PEMBINAAN_MENIT,
    pencatatan: { boleh: alasan === null, alasan },
    ringkasan: ringkasanAntrean(daftar),
    daftar,
  };
}
