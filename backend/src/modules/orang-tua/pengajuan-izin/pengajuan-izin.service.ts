import path from "node:path";
import { AppError } from "../../../lib/AppError.js";
import { env } from "../../../lib/env.js";
import { MAKS_HARI_MUNDUR_IZIN, MAKS_HARI_PERIODE_IZIN, MAKS_HARI_SAKIT_TANPA_LAMPIRAN } from "../../../lib/jamPelajaran.js";
import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { kirimNotifikasi } from "../../../lib/notifikasi.js";
import { formatTanggalIndonesia, keTanggalDb, tambahHari, tanggalHariIni } from "../../../lib/waktu.js";
import * as izinRepo from "../../umum/izin.repository.js";
import { idAkunWaliAktif, jumlahHariPeriode, keTampilanPengajuan, LABEL_JENIS_IZIN, periodeIzin } from "../../umum/izin.service.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import { profilAnak } from "../orang-tua.bersama.js";
import type { AjukanIzinBody } from "./pengajuan-izin.schema.js";
import * as repo from "./pengajuan-izin.repository.js";

const LABEL_STATUS = { MENUNGGU: "menunggu verifikasi", DISETUJUI: "sudah disetujui", DITOLAK: "ditolak" } as const;

/** Halaman Pengajuan Izin: riwayat pengajuan anak terpilih (terbaru dulu) + teks regulasi. */
export async function daftar(idAkun: number, idMurid: number) {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const baris = await izinRepo.daftarPengajuan({ idMurid: anak.id });
  return {
    murid: profilAnak(anak),
    pengajuan: baris.map(keTampilanPengajuan),
    regulasi: {
      maksHariSakitTanpaLampiran: MAKS_HARI_SAKIT_TANPA_LAMPIRAN,
      maksHariMundur: MAKS_HARI_MUNDUR_IZIN,
      kontakPosPiket: env.KONTAK_POS_PIKET || null,
    },
  };
}

/** File yang diterima multer (hanya field yang dipakai). */
export type BerkasLampiran = { filename: string; originalname: string; mimetype: string; size: number };

/**
 * Nama file asli untuk ditampilkan. Busboy membaca nama berkas sebagai latin1,
 * jadi diubah ke UTF-8 agar huruf non-ASCII tidak rusak; karakter kontrol & folder dibuang.
 */
function namaFileAsli(nama: string): string {
  const utf8 = Buffer.from(nama, "latin1").toString("utf8");
  const tanpaFolder = path.basename(utf8.replace(/\\/g, "/"));
  return tanpaFolder.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "lampiran";
}

/** Aturan tanggal & lampiran (PLAN.md Fase 14). */
function periksaAturan(body: AjukanIzinBody, adaLampiran: boolean, sekarang: Date) {
  const batasMundur = tambahHari(tanggalHariIni(sekarang), -MAKS_HARI_MUNDUR_IZIN);
  if (body.tanggalMulai < batasMundur) {
    throw new AppError(400, `Tanggal mulai paling jauh ${MAKS_HARI_MUNDUR_IZIN} hari ke belakang (${formatTanggalIndonesia(batasMundur)}).`);
  }
  const jumlahHari = jumlahHariPeriode(body.tanggalMulai, body.tanggalSelesai);
  if (jumlahHari > MAKS_HARI_PERIODE_IZIN) {
    throw new AppError(400, `Periode izin maksimal ${MAKS_HARI_PERIODE_IZIN} hari dalam satu pengajuan.`);
  }
  if (body.jenis === "SAKIT" && jumlahHari > MAKS_HARI_SAKIT_TANPA_LAMPIRAN && !adaLampiran) {
    throw new AppError(400, `Izin sakit lebih dari ${MAKS_HARI_SAKIT_TANPA_LAMPIRAN} hari wajib melampirkan surat keterangan dokter.`);
  }
}

export async function ajukan(idAkun: number, body: AjukanIzinBody, berkas: BerkasLampiran | undefined, sekarang: Date = new Date()) {
  const anak = await ambilAnakMilikOrangTua(idAkun, body.idMurid);
  if (!anak.aktif) throw new AppError(400, `${anak.nama} sudah tidak aktif sehingga tidak dapat diajukan izin.`);
  periksaAturan(body, berkas !== undefined, sekarang);

  const mulai = keTanggalDb(body.tanggalMulai);
  const selesai = keTanggalDb(body.tanggalSelesai);
  const bertumpang = await repo.pengajuanBertumpang(anak.id, mulai, selesai);
  if (bertumpang) {
    const periode = periodeIzin(bertumpang.tanggalMulai, bertumpang.tanggalSelesai);
    throw new AppError(409, `Periode ini bertumpang dengan pengajuan ${LABEL_JENIS_IZIN[bertumpang.jenis]} (${periode}) yang ${LABEL_STATUS[bertumpang.status]}.`);
  }

  const orangTua = await repo.idOrangTuaDariAkun(idAkun);
  if (!orangTua) throw new AppError(403, "Akun ini tidak terhubung ke data orang tua.");

  const baris = await repo.buatPengajuan({
    idOrangTua: orangTua.id,
    idMurid: anak.id,
    jenis: body.jenis,
    tanggalMulai: mulai,
    tanggalSelesai: selesai,
    alasan: body.alasan,
    lampiran: berkas ? { path: berkas.filename, nama: namaFileAsli(berkas.originalname), mime: berkas.mimetype, ukuran: berkas.size } : null,
    diajukanPada: sekarang,
  });

  await kirimNotifikasiPengajuanBaru(baris, sekarang);
  await catatAktivitas({
    idAkun,
    jenis: "AJUKAN_IZIN",
    deskripsi: `Pengajuan ${LABEL_JENIS_IZIN[baris.jenis]} ${anak.nama} (${anak.kelas.namaKelas}) ${periodeIzin(mulai, selesai)}`,
    entitas: "pengajuan_izin",
    idEntitas: baris.id,
  });
  return keTampilanPengajuan(baris);
}

/** Ke wali kelas bila punya akun aktif; bila tidak, ke semua admin (admin yang memverifikasi). */
async function kirimNotifikasiPengajuanBaru(b: izinRepo.BarisPengajuan, sekarang: Date) {
  const idAkunWali = idAkunWaliAktif(b);
  const penerima = idAkunWali ? [idAkunWali] : (await izinRepo.akunAdminAktif()).map((a) => a.id);
  await kirimNotifikasi(
    penerima.map((idAkun) => ({
      idAkun,
      idMurid: b.murid.id,
      jenis: "PENGAJUAN_IZIN_BARU" as const,
      judul: `Pengajuan ${LABEL_JENIS_IZIN[b.jenis].toLowerCase()} baru: ${b.murid.nama} (${b.murid.kelas.namaKelas})`,
      pesan: `Periode ${periodeIzin(b.tanggalMulai, b.tanggalSelesai)}. Menunggu verifikasi.`,
      tautan: idAkunWali ? "/guru/verifikasi-izin" : "/admin/izin",
      waktu: sekarang,
    })),
  );
}
