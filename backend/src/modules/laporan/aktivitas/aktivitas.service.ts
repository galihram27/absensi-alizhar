import type { JenisAktivitas } from "@prisma/client";
import { buatBerkasLaporan, type FormatEkspor } from "../../../lib/ekspor.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { formatWaktuJakarta } from "../../../lib/waktu.js";
import { keteranganPeriode, namaFileLaporan } from "../laporan.bersama.js";
import type { FilterData } from "../laporan.schema.js";
import * as repo from "./aktivitas.repository.js";

export const LABEL_JENIS_AKTIVITAS: Record<JenisAktivitas, string> = {
  LOGIN: "Login",
  SINKRONISASI: "Sinkronisasi Data",
  PEMETAAN_ORANG_TUA: "Pemetaan Orang Tua",
  KELOLA_ORANG_TUA: "Data Orang Tua",
  BUAT_AKUN: "Pembuatan Akun",
  UBAH_AKUN: "Perubahan Akun",
  RESET_PASSWORD: "Reset Password",
  HAPUS_AKUN: "Penghapusan Akun",
  SUBMIT_ABSENSI: "Presensi Pelajaran",
  CATAT_KETERLAMBATAN: "Keterlambatan",
  AJUKAN_IZIN: "Pengajuan Izin",
  VERIFIKASI_IZIN: "Verifikasi Izin",
};

type Baris = Awaited<ReturnType<typeof repo.daftar>>[number];

function namaPelaku(b: Baris): string {
  if (!b.akun) return "Sistem";
  return b.akun.admin?.nama ?? b.akun.guru?.nama ?? b.akun.orangTua?.nama ?? b.akun.username ?? "Pengguna";
}

function keTampilan(b: Baris) {
  return {
    id: b.id,
    waktu: b.waktu,
    jenis: b.jenis,
    labelJenis: LABEL_JENIS_AKTIVITAS[b.jenis],
    deskripsi: b.deskripsi,
    pelaku: namaPelaku(b),
  };
}

export async function daftar(filter: FilterData, page: number, limit: number) {
  const [baris, total] = await Promise.all([repo.daftar(filter, keSkipTake(page, limit)), repo.hitung(filter)]);
  return { data: baris.map(keTampilan), total, page, limit };
}

export async function ekspor(filter: FilterData, format: FormatEkspor) {
  const baris = (await repo.daftar(filter)).map(keTampilan);
  return buatBerkasLaporan({
    format,
    judul: "Laporan Aktivitas Sistem",
    keterangan: keteranganPeriode(filter, "Semua pengguna"),
    namaSheet: "Aktivitas Sistem",
    namaFileDasar: namaFileLaporan("Aktivitas", filter),
    kolom: [
      { judul: "No", kunci: "no", lebar: 5, rataKanan: true },
      { judul: "Waktu", kunci: "waktu", lebar: 17 },
      { judul: "Pelaku", kunci: "pelaku", lebar: 24 },
      { judul: "Jenis", kunci: "jenis", lebar: 18 },
      { judul: "Deskripsi", kunci: "deskripsi", lebar: 50 },
    ],
    baris: baris.map((b, i) => ({
      no: i + 1,
      waktu: `${formatWaktuJakarta(b.waktu)} WIB`,
      pelaku: b.pelaku,
      jenis: b.labelJenis,
      deskripsi: b.deskripsi,
    })),
  });
}
