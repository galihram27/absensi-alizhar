import { ambilAnakMilikOrangTua } from "../../../lib/kepemilikan.js";
import { statusSesiOrangTua, type StatusKehadiranOrangTua } from "../../../lib/statusKehadiran.js";
import { jamDariKolomTime } from "../../../lib/waktu.js";
import * as repo from "../orang-tua.repository.js";

const JUMLAH_AKTIVITAS = 10;

const LABEL_STATUS: Record<StatusKehadiranOrangTua, string> = {
  HADIR: "Hadir",
  HADIR_TERLAMBAT: "Hadir terlambat",
  IZIN: "Izin",
  SAKIT: "Sakit",
  ALFA: "Tidak hadir",
  MENUNGGU: "Menunggu",
};

type Aktivitas = {
  id: string;
  jenis: "PRESENSI" | "NOTIFIKASI";
  waktu: string;
  judul: string;
  keterangan: string;
  /** Hanya untuk presensi: warna titik di daftar. */
  status: StatusKehadiranOrangTua | null;
};

/** Kartu "Notifikasi & Aktivitas Terbaru": presensi yang baru disimpan guru + notifikasi (terlambat, izin). */
export async function daftar(idAkun: number, idMurid: number): Promise<Aktivitas[]> {
  const anak = await ambilAnakMilikOrangTua(idAkun, idMurid);
  const [presensi, notifikasi] = await Promise.all([
    repo.presensiTerbaru(anak.id, JUMLAH_AKTIVITAS),
    repo.notifikasiTerbaru(idAkun, anak.id, JUMLAH_AKTIVITAS),
  ]);

  // Jam tiba dibutuhkan agar status "Hadir Terlambat" sama dengan halaman lain.
  const tibaTerlambat = await repo.jamTibaPadaTanggal(
    anak.id,
    presensi.map((p) => p.tanggal),
  );
  const jamTibaPerTanggal = new Map(tibaTerlambat.map((t) => [t.tanggal.getTime(), jamDariKolomTime(t.jamDatang)]));

  const dariPresensi: Aktivitas[] = presensi.map((p) => {
    const status = statusSesiOrangTua(p.status, jamDariKolomTime(p.jadwal.jamMulai), jamTibaPerTanggal.get(p.tanggal.getTime()) ?? null);
    return {
      id: `presensi-${p.id}`,
      jenis: "PRESENSI",
      waktu: p.waktuSubmit.toISOString(),
      judul: `${LABEL_STATUS[status]} pada jam pelajaran ${p.jadwal.mapel.namaMapel}`,
      keterangan: `Dicatat oleh ${p.guruPencatat.nama} • Kelas ${p.jadwal.kelas.namaKelas}`,
      status,
    };
  });

  const dariNotifikasi: Aktivitas[] = notifikasi.map((n) => ({
    id: `notifikasi-${n.id}`,
    jenis: "NOTIFIKASI",
    waktu: n.waktu.toISOString(),
    judul: n.judul,
    keterangan: n.pesan,
    status: n.jenis === "TERLAMBAT" ? "HADIR_TERLAMBAT" : null,
  }));

  return [...dariPresensi, ...dariNotifikasi].sort((a, b) => b.waktu.localeCompare(a.waktu)).slice(0, JUMLAH_AKTIVITAS);
}
