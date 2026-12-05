import { beforeEach, describe, expect, it, vi } from "vitest";
import { keJamDb, keTanggalDb } from "../src/lib/waktu.js";

// Repository di-mock agar status sesi bisa diuji dengan jam tiruan tanpa database.
vi.mock("../src/modules/guru-ampu/guru-ampu.repository.js", () => ({
  cariIdGuru: vi.fn(),
  jadwalGuru: vi.fn(),
  jumlahSiswaAktifPerKelas: vi.fn(),
  sesiSudahDiabsen: vi.fn(),
  rekapStatusPerTanggal: vi.fn(),
}));

const repo = await import("../src/modules/guru-ampu/guru-ampu.repository.js");
const dashboard = await import("../src/modules/guru-ampu/dashboard/dashboard.service.js");
const jadwal = await import("../src/modules/guru-ampu/jadwal/jadwal.service.js");

/** Jam tiruan: Senin 16 Nov 2026 pukul `jam` WIB. */
function seninPukul(jam: string) {
  return new Date(`2026-11-16T${jam}:00+07:00`);
}

function buatJadwal(id: number, hari: "SENIN" | "SELASA", mulai: string, selesai: string, kelas: { id: number; namaKelas: string }) {
  return {
    id,
    hari,
    jamKeMulai: 1,
    jamKeSelesai: 2,
    jamMulai: keJamDb(mulai),
    jamSelesai: keJamDb(selesai),
    kelas,
    mapel: { id: 1, namaMapel: "Matematika" },
    ruang: { namaRuang: `Ruang ${kelas.namaKelas}`, gedung: null },
  };
}

const KELAS_7A = { id: 1, namaKelas: "7A" };
const KELAS_8B = { id: 2, namaKelas: "8B" };

beforeEach(() => {
  vi.mocked(repo.cariIdGuru).mockResolvedValue(10);
  vi.mocked(repo.jadwalGuru).mockResolvedValue([
    buatJadwal(101, "SENIN", "07:15", "08:35", KELAS_7A),
    buatJadwal(102, "SENIN", "08:35", "09:15", KELAS_8B),
    buatJadwal(103, "SENIN", "10:15", "11:35", KELAS_7A),
    buatJadwal(201, "SELASA", "07:15", "08:35", KELAS_8B),
  ]);
  vi.mocked(repo.jumlahSiswaAktifPerKelas).mockResolvedValue([
    { idKelas: 1, _count: { _all: 30 } },
    { idKelas: 2, _count: { _all: 28 } },
  ] as never);
  // Hanya sesi pertama hari Senin yang sudah diabsen.
  vi.mocked(repo.sesiSudahDiabsen).mockResolvedValue([{ idJadwal: 101, tanggal: keTanggalDb("2026-11-16") }] as never);
  vi.mocked(repo.rekapStatusPerTanggal).mockResolvedValue([
    { tanggal: keTanggalDb("2026-11-16"), status: "HADIR", _count: { _all: 27 } },
    { tanggal: keTanggalDb("2026-11-16"), status: "IZIN", _count: { _all: 2 } },
    { tanggal: keTanggalDb("2026-11-16"), status: "ALFA", _count: { _all: 1 } },
  ] as never);
});

describe("Fase 10 — dashboard guru ampu (jam tiruan)", () => {
  it("status sesi berubah mengikuti jam", async () => {
    const statusPukul = async (jam: string) =>
      (await dashboard.ambilDashboard(1, seninPukul(jam))).sesiHariIni.map((s) => s.status);

    expect(await statusPukul("07:00")).toEqual(["SELESAI", "MENUNGGU", "MENUNGGU"]);
    expect(await statusPukul("08:35")).toEqual(["SELESAI", "BELUM_DIABSEN", "MENUNGGU"]);
    expect(await statusPukul("12:00")).toEqual(["SELESAI", "BELUM_DIABSEN", "BELUM_DIABSEN"]);
  });

  it("Absensi Belum Diisi = sesi hari ini yang sudah mulai tanpa record", async () => {
    const hasil = await dashboard.ambilDashboard(1, seninPukul("09:00"));
    expect(hasil.absensiBelumDiisi).toEqual([{ idJadwal: 102, namaKelas: "8B", sesiKe: 2 }]);
    expect(hasil.ringkasanHariIni).toEqual({ total: 3, selesai: 1, belumDiabsen: 1, menunggu: 1 });
  });

  it("sesi hari ini diberi nomor urut dan tanggal hari ini; kelas diampu unik", async () => {
    const hasil = await dashboard.ambilDashboard(1, seninPukul("09:00"));
    expect(hasil.sesiHariIni.map((s) => [s.sesiKe, s.tanggal])).toEqual([
      [1, "2026-11-16"],
      [2, "2026-11-16"],
      [3, "2026-11-16"],
    ]);
    expect(hasil.kelasDiampu).toEqual({ jumlahRombel: 2, daftar: [{ id: 1, nama: "7A" }, { id: 2, nama: "8B" }], jumlahSiswa: 58 });
  });

  it("rekap pekan: persen hadir dan per hari Senin–Jumat", async () => {
    const { rekapPekan } = await dashboard.ambilDashboard(1, seninPukul("12:00"));
    expect(rekapPekan).toMatchObject({ persenHadir: 90, hadir: 27, izinSakit: 2, alfa: 1 });
    expect(rekapPekan.perHari.map((h) => h.persenHadir)).toEqual([90, null, null, null, null]);
  });

  it("akun GURU tanpa data guru → 403", async () => {
    vi.mocked(repo.cariIdGuru).mockResolvedValue(null);
    await expect(dashboard.ambilDashboard(1, seninPukul("09:00"))).rejects.toMatchObject({ status: 403 });
  });
});

describe("Fase 10 — jadwal mengajar mingguan", () => {
  it("tanpa filter: semua sesi sepekan; sesi Selasa pekan ini masih menunggu", async () => {
    const hasil = await jadwal.ambilJadwal(1, {}, seninPukul("09:00"));
    expect(hasil.sesi).toHaveLength(4);
    expect(hasil.sesi[3]).toMatchObject({ hari: "SELASA", tanggal: "2026-11-17", status: "MENUNGGU" });
  });

  it("filter hari & kelas; opsi dropdown tetap lengkap", async () => {
    const hasil = await jadwal.ambilJadwal(1, { hari: "SENIN", idKelas: 1 }, seninPukul("09:00"));
    expect(hasil.sesi.map((s) => s.idJadwal)).toEqual([101, 103]);
    expect(hasil.opsiKelas).toHaveLength(2);
  });

  it("KPI: agenda hari ini & siswa terjadwal (rombel yang sama dihitung sekali)", async () => {
    const hasil = await jadwal.ambilJadwal(1, {}, seninPukul("09:00"));
    expect(hasil.agendaHariIni.total).toBe(3);
    expect(hasil.siswaTerjadwal).toEqual({ jumlahSiswa: 58, jumlahRombel: 2, rataRataKehadiran: 90 });
  });
});
