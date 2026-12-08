import { describe, expect, it, vi } from "vitest";

// ringkasanJam() tidak menyentuh database; repository di-mock agar modul bisa dimuat tanpa koneksi.
vi.mock("../src/modules/orang-tua/orang-tua.repository.js", () => ({}));

const { ringkasanJam } = await import("../src/modules/orang-tua/orang-tua.bersama.js");

describe("ringkasanJam (kolom Ringkasan Jam di Riwayat Presensi)", () => {
  it("jam berurutan dengan status sama digabung", () => {
    expect(
      ringkasanJam([
        { jamKeMulai: 1, jamKeSelesai: 2, status: "HADIR_TERLAMBAT" },
        { jamKeMulai: 3, jamKeSelesai: 4, status: "HADIR" },
        { jamKeMulai: 5, jamKeSelesai: 6, status: "HADIR" },
        { jamKeMulai: 7, jamKeSelesai: 8, status: "MENUNGGU" },
      ]),
    ).toBe("Jam 1–2 Hadir Terlambat, Jam 3–6 Hadir, Jam 7–8 Menunggu");
  });

  it("satu status untuk sehari penuh & tanpa presensi", () => {
    expect(
      ringkasanJam([
        { jamKeMulai: 1, jamKeSelesai: 2, status: "ALFA" },
        { jamKeMulai: 3, jamKeSelesai: 4, status: "ALFA" },
      ]),
    ).toBe("Jam 1–4 Tidak Hadir");
    expect(ringkasanJam([])).toBe("Belum ada presensi");
  });
});
