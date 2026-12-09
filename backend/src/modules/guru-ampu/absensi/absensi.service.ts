import type { Hari, JenisIzin, StatusPelajaran } from "@prisma/client";
import { AppError } from "../../../lib/AppError.js";
import { hariJadwal, MENIT_BUKA_ABSENSI_SEBELUM_SESI, modeDemoAktif } from "../../../lib/jamPelajaran.js";
import { ambilJadwalMilikGuru } from "../../../lib/kepemilikan.js";
import { akunOrangTuaDariMurid, kirimNotifikasi } from "../../../lib/notifikasi.js";
import { aksesAbsensi } from "../../../lib/statusKehadiran.js";
import {
  formatTanggalIndonesia,
  hariDariTanggal,
  jamDariKolomTime,
  jamSekarang,
  keTanggalDb,
  keWaktuJakarta,
  tambahHari,
  tanggalHariIni,
} from "../../../lib/waktu.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import { ambilTahunAjaranAktif, hitungPekanKe } from "../../umum/umum.service.js";
import { idGuruDariAkun } from "../guru-ampu.bersama.js";
import * as repoGuru from "../guru-ampu.repository.js";
import type { SimpanAbsensiBody } from "./absensi.schema.js";
import * as repo from "./absensi.repository.js";

type JadwalMilikGuru = Awaited<ReturnType<typeof ambilJadwalMilikGuru>>;

/** "SENIN" → "Senin", "JUMAT" → "Jumat". */
function namaHari(hari: Hari): string {
  return hari.charAt(0) + hari.slice(1).toLowerCase();
}

/** Pengajuan Dispensasi dicatat sebagai Izin (PLAN.md Keputusan default #9). */
function statusDariIzin(jenis: JenisIzin): StatusPelajaran {
  return jenis === "SAKIT" ? "SAKIT" : "IZIN";
}

/** Pastikan guru pengampu, tanggal cocok dengan hari jadwal, lalu tentukan apakah absensi boleh diisi. */
async function siapkanSesi(idAkun: number, idJadwal: number, tanggal: string, sekarang: Date) {
  const idGuru = await idGuruDariAkun(idAkun);
  const jadwal = await ambilJadwalMilikGuru(idGuru, idJadwal);
  if (hariJadwal(hariDariTanggal(tanggal)) !== jadwal.hari) {
    throw new AppError(400, `Tanggal tidak sesuai: jadwal ini berlangsung setiap hari ${namaHari(jadwal.hari)}.`);
  }

  const mulaiSesi = keWaktuJakarta(tanggal, jamDariKolomTime(jadwal.jamMulai));
  let akses = aksesAbsensi(tanggal, mulaiSesi, MENIT_BUKA_ABSENSI_SEBELUM_SESI, sekarang);
  // Mode demo: sesi hari ini (sebelum jamnya) dan tanggal yang sudah lewat boleh diisi, agar penguji bisa
  // mencoba kapan saja. Tanggal mendatang tetap belum dibuka.
  const bukanTanggalMendatang = tanggal <= tanggalHariIni(sekarang);
  if (modeDemoAktif() && bukanTanggalMendatang) akses = "TERBUKA";
  if (akses === "BELUM_DIBUKA") {
    const waktuBuka = new Date(mulaiSesi.getTime() - MENIT_BUKA_ABSENSI_SEBELUM_SESI * 60_000);
    throw new AppError(403, `Absensi sesi ini baru dapat dibuka mulai pukul ${jamSekarang(waktuBuka)} WIB.`);
  }
  return { idGuru, jadwal, akses };
}

/** Urutan sesi guru di hari itu ("Sesi 3"). */
async function urutanSesi(idGuru: number, jadwal: JadwalMilikGuru): Promise<number> {
  const semuaJadwal = await repoGuru.jadwalGuru(idGuru); // sudah urut jam mulai
  const jadwalHariItu = semuaJadwal.filter((j) => j.hari === jadwal.hari);
  return jadwalHariItu.findIndex((j) => j.id === jadwal.id) + 1;
}

async function pekanKeUntuk(tanggal: string): Promise<number | null> {
  const tahunAjaran = await ambilTahunAjaranAktif();
  if (!tahunAjaran) return null;
  return hitungPekanKe(tanggal, tahunAjaran.tanggalMulai, tahunAjaran.tanggalSelesai);
}

/** Daftar murid aktif rombel + status tersimpan; murid berizin (disetujui) yang belum diisi otomatis Izin/Sakit. */
export async function ambil(idAkun: number, idJadwal: number, tanggalDiminta?: string, sekarang: Date = new Date()) {
  const tanggal = tanggalDiminta ?? tanggalHariIni(sekarang);
  const { idGuru, jadwal, akses } = await siapkanSesi(idAkun, idJadwal, tanggal, sekarang);
  const tanggalDb = keTanggalDb(tanggal);

  const murid = await repo.muridAktifKelas(jadwal.kelas.id);
  const [tersimpan, izin, sesiKe, pekanKe] = await Promise.all([
    repo.absensiTersimpan(idJadwal, tanggalDb),
    repo.izinDisetujui(
      murid.map((m) => m.id),
      tanggalDb,
    ),
    urutanSesi(idGuru, jadwal),
    pekanKeUntuk(tanggal),
  ]);

  const statusTersimpan = new Map(tersimpan.map((t) => [t.idMurid, t.status]));
  const izinPerMurid = new Map(izin.map((i) => [i.idMurid, i.jenis]));
  const waktuSubmitTerakhir = tersimpan.reduce<Date | null>((terbaru, t) => (terbaru && terbaru > t.waktuSubmit ? terbaru : t.waktuSubmit), null);

  return {
    sesi: {
      idJadwal: jadwal.id,
      tanggal,
      hari: jadwal.hari,
      sesiKe,
      jamKeMulai: jadwal.jamKeMulai,
      jamKeSelesai: jadwal.jamKeSelesai,
      jamMulai: jamDariKolomTime(jadwal.jamMulai),
      jamSelesai: jamDariKolomTime(jadwal.jamSelesai),
      kelas: { id: jadwal.kelas.id, nama: jadwal.kelas.namaKelas },
      mapel: { id: jadwal.mapel.id, nama: jadwal.mapel.namaMapel },
      ruang: { nama: jadwal.ruang.namaRuang, gedung: jadwal.ruang.gedung },
    },
    pekanKe,
    akses,
    sudahDisimpan: tersimpan.length > 0,
    waktuSubmit: waktuSubmitTerakhir,
    murid: murid.map((m) => {
      const jenisIzin = izinPerMurid.get(m.id) ?? null;
      const statusPrefill = jenisIzin ? statusDariIzin(jenisIzin) : null;
      return {
        idMurid: m.id,
        nis: m.nis,
        nama: m.nama,
        jenisKelamin: m.jenisKelamin,
        status: statusTersimpan.get(m.id) ?? statusPrefill,
        izinDisetujui: jenisIzin,
      };
    }),
  };
}

/** Semua murid aktif rombel wajib tepat satu kali ada di daftar. */
function pastikanEntriLengkap(entri: SimpanAbsensiBody["entri"], daftarIdMurid: number[]) {
  const idDikirim = entri.map((e) => e.idMurid);
  if (new Set(idDikirim).size !== idDikirim.length) {
    throw new AppError(400, "Setiap siswa hanya boleh memiliki satu status presensi.");
  }
  const idRombel = new Set(daftarIdMurid);
  if (idDikirim.some((id) => !idRombel.has(id))) {
    throw new AppError(400, "Daftar presensi memuat siswa yang bukan anggota rombel ini.");
  }
  if (idDikirim.length !== daftarIdMurid.length) {
    throw new AppError(400, "Semua siswa wajib diberi status presensi.");
  }
}

export async function simpan(idAkun: number, idJadwal: number, body: SimpanAbsensiBody, sekarang: Date = new Date()) {
  const { idGuru, jadwal, akses } = await siapkanSesi(idAkun, idJadwal, body.tanggal, sekarang);
  if (akses === "TERKUNCI") throw new AppError(403, "Absensi sesi ini sudah terkunci karena tanggalnya sudah lewat.");

  const tanggalDb = keTanggalDb(body.tanggal);
  const murid = await repo.muridAktifKelas(jadwal.kelas.id);
  pastikanEntriLengkap(
    body.entri,
    murid.map((m) => m.id),
  );

  const sebelumnya = new Map((await repo.absensiTersimpan(idJadwal, tanggalDb)).map((t) => [t.idMurid, t.status]));
  await repo.simpanAbsensi({ idJadwal, tanggal: tanggalDb, idGuru, entri: body.entri });

  // Hanya murid yang BARU menjadi Alfa yang memicu notifikasi (menyimpan ulang tidak mengirim lagi).
  const idBaruAlfa = body.entri.filter((e) => e.status === "ALFA" && sebelumnya.get(e.idMurid) !== "ALFA").map((e) => e.idMurid);
  const namaMurid = new Map(murid.map((m) => [m.id, m.nama]));
  await kirimNotifikasiAlfa(idBaruAlfa, namaMurid, jadwal, body.tanggal, sekarang);

  await catatAktivitas({
    idAkun,
    jenis: "SUBMIT_ABSENSI",
    deskripsi: `Submit absensi ${jadwal.mapel.namaMapel} kelas ${jadwal.kelas.namaKelas} (${formatTanggalIndonesia(body.tanggal)})`,
    entitas: "jadwal",
    idEntitas: idJadwal,
  });

  return ambil(idAkun, idJadwal, body.tanggal, sekarang);
}

/** Notifikasi Alfa ke akun orang tua, paling banyak sekali per murid per hari. */
async function kirimNotifikasiAlfa(
  idMurid: number[],
  namaMurid: Map<number, string>,
  jadwal: JadwalMilikGuru,
  tanggal: string,
  sekarang: Date,
) {
  if (idMurid.length === 0) return;

  const awalHari = keWaktuJakarta(tanggal, "00:00");
  const awalBesok = keWaktuJakarta(tambahHari(tanggal, 1), "00:00");
  const sudahDinotif = new Set(await repo.muridSudahDinotifAlfa(idMurid, awalHari, awalBesok));
  const perluDinotif = idMurid.filter((id) => !sudahDinotif.has(id));
  if (perluDinotif.length === 0) return;

  const penerima = await akunOrangTuaDariMurid(perluDinotif);
  await kirimNotifikasi(
    penerima.map(({ idMurid: id, idAkun }) => ({
      idAkun,
      idMurid: id,
      jenis: "ALFA" as const,
      judul: `${namaMurid.get(id)} tidak hadir tanpa keterangan`,
      pesan: `Tercatat Alfa pada jam pelajaran ${jadwal.mapel.namaMapel} (jam ke-${jadwal.jamKeMulai}–${jadwal.jamKeSelesai}), ${formatTanggalIndonesia(tanggal)}.`,
      tautan: "/orang-tua/riwayat",
      waktu: sekarang,
    })),
  );
}
