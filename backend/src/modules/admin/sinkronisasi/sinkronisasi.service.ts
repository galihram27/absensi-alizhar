import { readFile } from "node:fs/promises";
import { AppError } from "../../../lib/AppError.js";
import { adalahProduksi, env } from "../../../lib/env.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import * as repo from "./sinkronisasi.repository.js";
import type { RencanaMurid } from "./sinkronisasi.repository.js";
import { dataSumberSchema, type DataSumber, type MuridSumber } from "./sinkronisasi.schema.js";

const SUMBER = "mock";
const LOKASI_DATA_DUMMY = new URL("../../../../prisma/data-sinkronisasi.json", import.meta.url);
// Log BERJALAN yang lebih tua dari ini dianggap macet (mis. server mati di tengah proses).
const BATAS_SINKRON_BERJALAN_MS = 5 * 60 * 1000;

/** File data sekolah dari FILE_DATA_SINKRONISASI; file dummy hanya boleh dipakai di luar produksi. */
function lokasiDataSumber(): string | URL {
  if (env.FILE_DATA_SINKRONISASI) return env.FILE_DATA_SINKRONISASI;
  if (adalahProduksi) {
    throw new AppError(503, "Sumber data sekolah belum diatur di server (FILE_DATA_SINKRONISASI). Hubungi pengelola server.");
  }
  return LOKASI_DATA_DUMMY;
}

/**
 * Ambil data mentah dari "website sekolah".
 * Untuk tahap ini dibaca dari file JSON. Saat API website sekolah sudah jelas, cukup ganti fungsi ini.
 */
export async function ambilDataSumber(): Promise<unknown> {
  const lokasi = lokasiDataSumber();
  let isi: string;
  try {
    isi = await readFile(lokasi, "utf8");
  } catch {
    throw new AppError(503, "File data sekolah tidak ditemukan di server. Hubungi pengelola server.");
  }
  try {
    return JSON.parse(isi);
  } catch {
    throw new AppError(422, "File data sekolah bukan JSON yang valid.");
  }
}

/** Pastikan bentuk & isi data sumber benar. Melempar AppError 422 dengan pesan yang bisa dibaca admin. */
export function validasiDataSumber(mentah: unknown): DataSumber {
  const hasil = dataSumberSchema.safeParse(mentah);
  if (!hasil.success) {
    const masalah = hasil.error.issues[0];
    const lokasi = masalah?.path.join(".") ?? "";
    throw new AppError(422, `Data sumber tidak valid (${lokasi}): ${masalah?.message ?? "format salah"}`);
  }
  const data = hasil.data;

  const nisDuplikat = cariDuplikat(data.murid.map((m) => m.nis));
  if (nisDuplikat) throw new AppError(422, `Data sumber tidak valid: NIS ${nisDuplikat} muncul lebih dari sekali.`);

  const kodeGuruDuplikat = cariDuplikat(data.guru.map((g) => g.kode));
  if (kodeGuruDuplikat) throw new AppError(422, `Data sumber tidak valid: kode guru ${kodeGuruDuplikat} muncul lebih dari sekali.`);

  const namaKelas = new Set(data.kelas.map((k) => k.nama));
  const muridTanpaKelas = data.murid.find((m) => !namaKelas.has(m.kelas));
  if (muridTanpaKelas) {
    throw new AppError(422, `Data sumber tidak valid: kelas "${muridTanpaKelas.kelas}" untuk NIS ${muridTanpaKelas.nis} tidak terdaftar.`);
  }

  const kodeGuru = new Set(data.guru.map((g) => g.kode));
  const kelasWaliTakDikenal = data.kelas.find((k) => k.waliKelas && !kodeGuru.has(k.waliKelas));
  if (kelasWaliTakDikenal) {
    throw new AppError(422, `Data sumber tidak valid: wali kelas ${kelasWaliTakDikenal.nama} (${kelasWaliTakDikenal.waliKelas}) tidak ada di daftar guru.`);
  }

  return data;
}

function cariDuplikat(nilai: string[]): string | null {
  const sudahAda = new Set<string>();
  for (const v of nilai) {
    if (sudahAda.has(v)) return v;
    sudahAda.add(v);
  }
  return null;
}

type MuridSaatIni = { nis: string; nama: string; jenisKelamin: string | null; aktif: boolean; kelas: { namaKelas: string } };

/**
 * Bandingkan murid di sumber dengan murid di database:
 * - belum ada → dibuat
 * - sudah ada tapi berbeda (nama/jenis kelamin/kelas, atau sebelumnya nonaktif) → diubah
 * - aktif di database tapi tidak ada lagi di sumber → dinonaktifkan (tidak dihapus)
 */
export function susunRencanaMurid(sumber: MuridSumber[], saatIni: MuridSaatIni[]): RencanaMurid {
  const muridDariNis = new Map(saatIni.map((m) => [m.nis, m]));
  const nisDiSumber = new Set(sumber.map((m) => m.nis));
  const rencana: RencanaMurid = { buat: [], ubah: [], nonaktifkanNis: [] };

  for (const m of sumber) {
    const lama = muridDariNis.get(m.nis);
    if (!lama) {
      rencana.buat.push(m);
      continue;
    }
    const berubah =
      lama.nama !== m.nama ||
      (lama.jenisKelamin ?? null) !== (m.jenisKelamin ?? null) ||
      lama.kelas.namaKelas !== m.kelas ||
      !lama.aktif;
    if (berubah) rencana.ubah.push(m);
  }

  for (const lama of saatIni) {
    if (lama.aktif && !nisDiSumber.has(lama.nis)) rencana.nonaktifkanNis.push(lama.nis);
  }

  return rencana;
}

export async function jalankanSinkronisasi(idAkun: number | null, sumberMentah?: unknown) {
  const batas = new Date(Date.now() - BATAS_SINKRON_BERJALAN_MS);
  if (await repo.adaSinkronisasiBerjalanSejak(batas)) {
    throw new AppError(409, "Sinkronisasi sedang berjalan. Tunggu beberapa saat lalu coba lagi.");
  }

  const log = await repo.buatLogBerjalan(idAkun, SUMBER);
  try {
    const data = validasiDataSumber(sumberMentah ?? (await ambilDataSumber()));
    const rencana = susunRencanaMurid(data.murid, await repo.ambilSemuaMurid());
    await repo.terapkanSinkronisasi(data, rencana);

    const ringkasan = {
      ditambah: rencana.buat.length,
      diperbarui: rencana.ubah.length,
      dinonaktifkan: rencana.nonaktifkanNis.length,
    };
    const pesan =
      `Data berhasil diperbaharui! ${ringkasan.ditambah} murid baru, ` +
      `${ringkasan.diperbarui} diperbarui, ${ringkasan.dinonaktifkan} dinonaktifkan.`;

    const selesai = await repo.selesaikanLog(log.id, { status: "SUKSES", ...ringkasan, pesan });
    await catatAktivitas({ idAkun, jenis: "SINKRONISASI", deskripsi: pesan, entitas: "log_sinkronisasi", idEntitas: log.id });
    return { status: selesai.status, ...ringkasan, pesan, waktu: selesai.waktuSelesai };
  } catch (err) {
    // Transaksi sudah dibatalkan otomatis; catat kegagalan di log agar terlihat di dashboard.
    const pesan = err instanceof AppError ? err.message : "Terjadi kesalahan saat menyimpan data sinkronisasi.";
    await repo.selesaikanLog(log.id, { status: "GAGAL", ditambah: 0, diperbarui: 0, dinonaktifkan: 0, pesan });
    if (err instanceof AppError) throw err;
    console.error(err);
    throw new AppError(500, pesan);
  }
}

export async function daftarLog(limit: number) {
  return repo.daftarLog(limit);
}
