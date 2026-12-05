import { describe, expect, it } from "vitest";
import { persenHadir, statusHarianDariSesi, statusPembinaan, statusPersenHadir, statusSesiGuru } from "../src/lib/statusKehadiran.js";

describe("lib/statusKehadiran", () => {
  it("prioritas status harian: Alfa > Sakit > Izin > Hadir", () => {
    expect(statusHarianDariSesi(["HADIR", "HADIR"])).toBe("HADIR");
    expect(statusHarianDariSesi(["HADIR", "IZIN"])).toBe("IZIN");
    expect(statusHarianDariSesi(["IZIN", "SAKIT", "HADIR"])).toBe("SAKIT");
    expect(statusHarianDariSesi(["SAKIT", "ALFA", "HADIR"])).toBe("ALFA");
    expect(statusHarianDariSesi([])).toBeNull();
  });

  it("persen hadir satu desimal, null bila tanpa data", () => {
    expect(persenHadir(39, 40)).toBe(97.5);
    expect(persenHadir(2, 3)).toBe(66.7);
    expect(persenHadir(0, 0)).toBeNull();
  });

  it("status persen sesuai ambang", () => {
    expect(statusPersenHadir(97.5)).toBe("OPTIMAL");
    expect(statusPersenHadir(95)).toBe("OPTIMAL");
    expect(statusPersenHadir(94.9)).toBe("PERLU_PERHATIAN");
    expect(statusPersenHadir(90)).toBe("PERLU_PERHATIAN");
    expect(statusPersenHadir(89.9)).toBe("RENDAH");
    expect(statusPersenHadir(null)).toBe("BELUM_ADA_DATA");
  });
});

describe("statusPembinaan", () => {
  const mulai = new Date("2026-11-16T00:10:00Z"); // 07:10 WIB

  it("belum diselesaikan & belum 20 menit → SEDANG", () => {
    expect(statusPembinaan(mulai, null, 20, new Date("2026-11-16T00:25:00Z"))).toBe("SEDANG");
  });

  it("lewat 20 menit tanpa tombol Selesaikan → SELESAI_OTOMATIS", () => {
    expect(statusPembinaan(mulai, null, 20, new Date("2026-11-16T00:30:00Z"))).toBe("SELESAI_OTOMATIS");
  });

  it("diselesaikan piket sebelum 20 menit → SELESAI_MANUAL", () => {
    expect(statusPembinaan(mulai, new Date("2026-11-16T00:22:00Z"), 20, new Date("2026-11-16T01:00:00Z"))).toBe("SELESAI_MANUAL");
  });
});

describe("statusSesiGuru", () => {
  const mulaiSesi = new Date("2026-11-16T01:15:00Z"); // Senin 08:15 WIB

  it("sudah ada record → SELESAI, apa pun jamnya", () => {
    expect(statusSesiGuru(true, mulaiSesi, new Date("2026-11-16T00:00:00Z"))).toBe("SELESAI");
  });

  it("belum ada record: sebelum jam mulai → MENUNGGU, sejak jam mulai → BELUM_DIABSEN", () => {
    expect(statusSesiGuru(false, mulaiSesi, new Date("2026-11-16T01:14:59Z"))).toBe("MENUNGGU");
    expect(statusSesiGuru(false, mulaiSesi, new Date("2026-11-16T01:15:00Z"))).toBe("BELUM_DIABSEN");
  });
});
