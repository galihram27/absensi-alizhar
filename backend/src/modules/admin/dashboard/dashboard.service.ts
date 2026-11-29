import { persenHadir, statusPersenHadir, type StatusPersen } from "../../../lib/statusKehadiran.js";
import { keTanggalDb, tanggalHariIni } from "../../../lib/waktu.js";
import * as repo from "./dashboard.repository.js";

const JUMLAH_AKTIVITAS_DITAMPILKAN = 5;

export type KehadiranJenjang = {
  tingkat: number;
  jumlahKelas: number;
  jumlahSiswa: number;
  /** Murid yang sudah tercatat presensinya hari ini (pembagi persentase). */
  jumlahTercatat: number;
  persenHadir: number | null;
  status: StatusPersen;
};

type LogAktivitas = Awaited<ReturnType<typeof repo.aktivitasTerbaru>>[number];

export async function ambilDashboard(sekarang: Date = new Date()) {
  const tanggalIni = tanggalHariIni(sekarang);

  const [ringkasan, kehadiran, aktivitas, sinkron] = await Promise.all([
    repo.ringkasanPerTingkat(),
    repo.kehadiranHarianPerTingkat(keTanggalDb(tanggalIni)),
    repo.aktivitasTerbaru(30), // ambil lebih banyak karena sebagian disaring di bawah
    repo.sinkronisasiTerakhir(),
  ]);

  const kehadiranPerJenjang: KehadiranJenjang[] = ringkasan.map((baris) => {
    const tingkat = Number(baris.tingkat);
    const hadirHariIni = kehadiran.find((k) => Number(k.tingkat) === tingkat);
    const jumlahTercatat = hadirHariIni ? Number(hadirHariIni.total) : 0;
    const jumlahHadir = hadirHariIni ? Number(hadirHariIni.hadir) : 0;
    const persen = persenHadir(jumlahHadir, jumlahTercatat);

    return {
      tingkat,
      jumlahKelas: Number(baris.jumlah_kelas),
      jumlahSiswa: Number(baris.jumlah_siswa),
      jumlahTercatat,
      persenHadir: persen,
      status: statusPersenHadir(persen),
    };
  });

  const aktivitasOperasional = aktivitas.filter((log) => !adalahAksiAtasAkunSendiri(log));
  const aktivitasTerbaru = aktivitasOperasional.slice(0, JUMLAH_AKTIVITAS_DITAMPILKAN).map((log) => ({
    id: log.id,
    jenis: log.jenis,
    deskripsi: log.deskripsi,
    waktu: log.waktu,
    pelaku: namaPelaku(log),
  }));

  let sinkronisasiTerakhir = null;
  if (sinkron) {
    sinkronisasiTerakhir = {
      waktu: sinkron.waktuSelesai ?? sinkron.waktuMulai,
      status: sinkron.status,
      pesan: sinkron.pesan,
    };
  }

  return { tanggal: tanggalIni, kehadiranPerJenjang, aktivitasTerbaru, sinkronisasiTerakhir };
}

/**
 * Aksi pengguna atas akunnya sendiri (mis. ganti password) tetap disimpan di log untuk audit,
 * tetapi tidak ditampilkan di kartu "Aktivitas Sistem Terbaru" karena bukan kegiatan operasional.
 */
function adalahAksiAtasAkunSendiri(log: LogAktivitas): boolean {
  const targetnyaAkun = log.entitas === "akun";
  const pelakuSamaDenganTarget = log.idEntitas !== null && log.idEntitas === log.idAkun;
  return targetnyaAkun && pelakuSamaDenganTarget;
}

/** Nama pelaku dari profil akunnya; log tanpa akun dianggap dilakukan sistem (mis. sinkronisasi terjadwal). */
function namaPelaku(log: LogAktivitas): string {
  const akun = log.akun;
  if (!akun) return "Sistem";
  return akun.admin?.nama ?? akun.guru?.nama ?? akun.orangTua?.nama ?? akun.username ?? "Pengguna";
}
