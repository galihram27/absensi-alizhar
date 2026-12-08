import { Prisma } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { DURASI_PEMBINAAN_MENIT } from "../../../lib/jamPelajaran.js";
import { akunOrangTuaDariMurid, kirimNotifikasi } from "../../../lib/notifikasi.js";
import { statusPembinaan, tindakLanjutKeterlambatan } from "../../../lib/statusKehadiran.js";
import { jamDariKolomTime, jamSekarang, keJamDb, keTanggalDb, tanggalHariIni } from "../../../lib/waktu.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import { akumulasiBulan, alasanTidakBolehMencatat, guruDariAkun, keTampilan } from "../guru-piket.bersama.js";
import type { CatatKeterlambatanBody } from "./catat.schema.js";
import * as repo from "./catat.repository.js";

/** Autocomplete form catat: murid aktif + akumulasi bulan ini + tindak lanjut bila dicatat sekarang. */
export async function cariMurid(kataKunci: string, sekarang: Date = new Date()) {
  const tanggal = tanggalHariIni(sekarang);
  const murid = await repo.cariMurid(kataKunci);
  const idMurid = murid.map((m) => m.id);
  const [akumulasi, tercatat] = await Promise.all([
    akumulasiBulan(tanggal, idMurid),
    repo.keterlambatanPadaTanggal(idMurid, keTanggalDb(tanggal)),
  ]);
  const jamTercatat = new Map(tercatat.map((t) => [t.idMurid, jamDariKolomTime(t.jamDatang)]));

  return murid.map((m) => {
    const akumulasiBulanIni = akumulasi.get(m.id) ?? 0;
    const sudahTercatat = jamTercatat.has(m.id);
    // Bila sudah tercatat hari ini, catatan itu sudah terhitung dalam akumulasi.
    const akumulasiSetelahDicatat = sudahTercatat ? akumulasiBulanIni : akumulasiBulanIni + 1;
    return {
      idMurid: m.id,
      nis: m.nis,
      nama: m.nama,
      kelas: m.kelas.namaKelas,
      akumulasiBulanIni,
      tindakLanjutJikaDicatat: tindakLanjutKeterlambatan(akumulasiSetelahDicatat),
      tercatatHariIniPukul: jamTercatat.get(m.id) ?? null,
    };
  });
}

function pesanSudahTercatat(nama: string, jamDatang: string) {
  return `${nama} sudah tercatat terlambat hari ini (tiba ${jamDatang} WIB).`;
}

/** Catat keterlambatan: jam tiba = jam server sekarang, timer pembinaan langsung berjalan. */
export async function catat(idAkun: number, body: CatatKeterlambatanBody, sekarang: Date = new Date()) {
  const guru = await guruDariAkun(idAkun);
  const alasan = await alasanTidakBolehMencatat(guru.id, sekarang);
  if (alasan) throw new AppError(403, alasan);

  const murid = await repo.cariMuridDenganId(body.idMurid);
  if (!murid) throw new AppError(404, "Siswa tidak ditemukan.");
  if (!murid.aktif) throw new AppError(400, `${murid.nama} sudah tidak aktif dan tidak dapat dicatat.`);

  const tanggal = tanggalHariIni(sekarang);
  const [sudahAda] = await repo.keterlambatanPadaTanggal([murid.id], keTanggalDb(tanggal));
  if (sudahAda) throw new AppError(409, pesanSudahTercatat(murid.nama, jamDariKolomTime(sudahAda.jamDatang)));

  const jamDatang = jamSekarang(sekarang);
  const baris = await simpanTanpaDuplikat(murid.nama, {
    idMurid: murid.id,
    idGuruPiket: guru.id,
    tanggal: keTanggalDb(tanggal),
    jamDatang: keJamDb(jamDatang),
    pembinaanMulai: sekarang,
    catatan: body.catatan || null,
  });

  const akumulasi = (await akumulasiBulan(tanggal, [murid.id])).get(murid.id) ?? 1;
  await kirimNotifikasiTerlambat(murid.id, murid.nama, jamDatang, sekarang);
  await catatAktivitas({
    idAkun,
    jenis: "CATAT_KETERLAMBATAN",
    deskripsi: `Mencatat keterlambatan ${murid.nama} (${baris.murid.kelas.namaKelas}) pukul ${jamDatang} WIB`,
    entitas: "absensi_harian",
    idEntitas: baris.id,
  });

  return keTampilan(baris, akumulasi, sekarang);
}

/** Dua piket bisa menyimpan murid yang sama bersamaan; constraint UNIQUE (murid, tanggal) yang menjadi penentu. */
async function simpanTanpaDuplikat(namaMurid: string, data: Parameters<typeof repo.buatKeterlambatan>[0]) {
  try {
    return await repo.buatKeterlambatan(data);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new AppError(409, `${namaMurid} sudah tercatat terlambat hari ini.`);
    }
    throw err;
  }
}

async function kirimNotifikasiTerlambat(idMurid: number, namaMurid: string, jamDatang: string, sekarang: Date) {
  const penerima = await akunOrangTuaDariMurid([idMurid]);
  await kirimNotifikasi(
    penerima.map(({ idAkun }) => ({
      idAkun,
      idMurid,
      jenis: "TERLAMBAT" as const,
      judul: `${namaMurid} tiba terlambat`,
      pesan: `Tercatat tiba di gerbang pukul ${jamDatang} WIB dan mengikuti pembinaan baca buku di perpustakaan (${DURASI_PEMBINAAN_MENIT} menit).`,
      tautan: "/orang-tua/kehadiran",
      waktu: sekarang,
    })),
  );
}

/** Tombol "Selesai": hentikan pembinaan sebelum 20 menit (tercatat "Disubmit piket"). */
export async function selesaikan(idAkun: number, id: number, sekarang: Date = new Date()) {
  const guru = await guruDariAkun(idAkun);
  const baris = await repo.cariKeterlambatan(id);
  if (!baris) throw new AppError(404, "Catatan keterlambatan tidak ditemukan.");
  if (baris.tanggal.toISOString().slice(0, 10) !== tanggalHariIni(sekarang)) {
    throw new AppError(400, "Hanya pembinaan hari ini yang dapat diselesaikan.");
  }
  const alasan = await alasanTidakBolehMencatat(guru.id, sekarang);
  if (alasan) throw new AppError(403, alasan);

  const status = statusPembinaan(baris.pembinaanMulai, baris.pembinaanDiselesaikanPada, DURASI_PEMBINAAN_MENIT, sekarang);
  if (status !== "SEDANG") throw new AppError(409, `Pembinaan ${baris.murid.nama} sudah selesai.`);

  const diperbarui = await repo.selesaikanPembinaan(id, sekarang);
  const akumulasi = (await akumulasiBulan(tanggalHariIni(sekarang), [baris.murid.id])).get(baris.murid.id) ?? 1;
  return keTampilan(diperbarui, akumulasi, sekarang);
}
