import type { JenisIzin, Role, StatusPengajuan } from "@prisma/client";
import { AppError } from "../../lib/AppError.js";
import { ambilAnakMilikOrangTua } from "../../lib/kepemilikan.js";
import { akunOrangTuaDariMurid, kirimNotifikasi } from "../../lib/notifikasi.js";
import { formatTanggalIndonesia } from "../../lib/waktu.js";
import * as repo from "./izin.repository.js";
import { catatAktivitas } from "./log-aktivitas.repository.js";

// Logika pengajuan izin yang dipakai bersama: tampilan, verifikasi (wali kelas & admin), dan akses lampiran.

export const LABEL_JENIS_IZIN: Record<JenisIzin, string> = { SAKIT: "Sakit", IZIN_KELUARGA: "Izin Keluarga", DISPENSASI: "Dispensasi" };

function tanggalTeks(tanggal: Date) {
  return tanggal.toISOString().slice(0, 10);
}

/** "17 Nov 2026" atau "17 Nov 2026 – 18 Nov 2026". */
export function periodeIzin(mulai: Date, selesai: Date): string {
  if (tanggalTeks(mulai) === tanggalTeks(selesai)) return formatTanggalIndonesia(mulai);
  return `${formatTanggalIndonesia(mulai)} – ${formatTanggalIndonesia(selesai)}`;
}

/** Jumlah hari kalender dalam periode (mulai & selesai ikut dihitung). */
export function jumlahHariPeriode(mulai: string, selesai: string): number {
  return (Date.parse(`${selesai}T00:00:00Z`) - Date.parse(`${mulai}T00:00:00Z`)) / 86_400_000 + 1;
}

/** Akun wali kelas murid itu bila ada dan masih aktif; null berarti verifikasi oleh admin. */
export function idAkunWaliAktif(b: repo.BarisPengajuan): number | null {
  const akun = b.murid.kelas.waliKelas?.akun;
  return akun && akun.status === "AKTIF" ? akun.id : null;
}

export function keTampilanPengajuan(b: repo.BarisPengajuan) {
  const v = b.verifikator;
  return {
    id: b.id,
    jenis: b.jenis,
    tanggalMulai: tanggalTeks(b.tanggalMulai),
    tanggalSelesai: tanggalTeks(b.tanggalSelesai),
    jumlahHari: jumlahHariPeriode(tanggalTeks(b.tanggalMulai), tanggalTeks(b.tanggalSelesai)),
    alasan: b.alasan,
    status: b.status,
    diajukanPada: b.diajukanPada.toISOString(),
    murid: { id: b.murid.id, nis: b.murid.nis, nama: b.murid.nama, kelas: b.murid.kelas.namaKelas },
    orangTua: b.orangTua.nama,
    waliKelas: b.murid.kelas.waliKelas?.nama ?? null,
    lampiran: b.lampiranNama ? { nama: b.lampiranNama, mime: b.lampiranMime, ukuran: b.lampiranUkuran } : null,
    verifikasi: b.diverifikasiPada
      ? {
          oleh: v ? (v.guru?.nama ?? v.admin?.nama ?? v.username) : null,
          pada: b.diverifikasiPada.toISOString(),
          catatan: b.catatanVerifikasi,
        }
      : null,
  };
}

export type InputVerifikasi = { status: Exclude<StatusPengajuan, "MENUNGGU">; catatan?: string };

/**
 * Setujui/tolak pengajuan yang masih menunggu. Orang tua diberi notifikasi, aksi dicatat ke log.
 * Bila disetujui padahal absensi dalam periode itu sudah tersimpan Alfa, status absensi TIDAK diubah otomatis:
 * daftar jam tersebut dikembalikan sebagai peringatan agar wali kelas menghubungi guru ampu (PLAN.md Fase 14).
 */
export async function verifikasiPengajuan(idAkunVerifikator: number, b: repo.BarisPengajuan, input: InputVerifikasi, sekarang: Date) {
  const pesanSudah = "Pengajuan ini sudah diverifikasi sebelumnya.";
  if (b.status !== "MENUNGGU") throw new AppError(409, pesanSudah);

  const catatan = input.catatan?.trim() || null;
  const berubah = await repo.verifikasi(b.id, { status: input.status, idVerifikator: idAkunVerifikator, diverifikasiPada: sekarang, catatanVerifikasi: catatan });
  if (berubah === 0) throw new AppError(409, pesanSudah);

  const disetujui = input.status === "DISETUJUI";
  const jenis = LABEL_JENIS_IZIN[b.jenis];
  const periode = periodeIzin(b.tanggalMulai, b.tanggalSelesai);
  const penerima = await akunOrangTuaDariMurid([b.murid.id]);
  await kirimNotifikasi(
    penerima.map(({ idAkun }) => ({
      idAkun,
      idMurid: b.murid.id,
      jenis: disetujui ? ("IZIN_DISETUJUI" as const) : ("IZIN_DITOLAK" as const),
      judul: `Pengajuan ${jenis.toLowerCase()} ${b.murid.nama} ${disetujui ? "disetujui" : "ditolak"}`,
      pesan: `Periode ${periode}.${catatan ? ` Catatan: ${catatan}` : ""}`,
      tautan: "/orang-tua/izin",
      waktu: sekarang,
    })),
  );
  await catatAktivitas({
    idAkun: idAkunVerifikator,
    jenis: "VERIFIKASI_IZIN",
    deskripsi: `${disetujui ? "Menyetujui" : "Menolak"} pengajuan ${jenis} ${b.murid.nama} (${b.murid.kelas.namaKelas}) ${periode}`,
    entitas: "pengajuan_izin",
    idEntitas: b.id,
  });

  const alfa = disetujui ? await repo.alfaDalamPeriode(b.murid.id, b.tanggalMulai, b.tanggalSelesai) : [];
  const terbaru = await repo.cariPengajuan(b.id);
  return {
    pengajuan: keTampilanPengajuan(terbaru!),
    peringatanAlfa: alfa.map((a) => ({
      tanggal: tanggalTeks(a.tanggal),
      jam: `Jam ${a.jadwal.jamKeMulai}–${a.jadwal.jamKeSelesai}`,
      mapel: a.jadwal.mapel.namaMapel,
    })),
  };
}

/** Lampiran hanya untuk: admin, wali kelas murid itu, atau orang tua yang terhubung ke murid itu. */
export async function ambilLampiran(pengguna: { id: number; role: Role }, id: number) {
  const b = await repo.cariPengajuan(id);
  if (!b) throw new AppError(404, "Pengajuan izin tidak ditemukan.");

  if (pengguna.role === "ORANG_TUA") await ambilAnakMilikOrangTua(pengguna.id, b.murid.id);
  if (pengguna.role === "GURU" && b.murid.kelas.waliKelas?.akun?.id !== pengguna.id) {
    throw new AppError(403, "Hanya wali kelas siswa ini yang dapat membuka lampiran.");
  }
  if (!b.lampiranPath || !b.lampiranNama) throw new AppError(404, "Pengajuan ini tidak memiliki lampiran.");
  // Kolom lampiran_path hanya berisi nama file acak; folder penyimpanan ditentukan server.
  return { berkas: b.lampiranPath, nama: b.lampiranNama, mime: b.lampiranMime ?? "application/octet-stream" };
}
