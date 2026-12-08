import { describe, expect, it } from "vitest";
import {
  aksesAbsensi,
  duaJalurSinkron,
  persenHadir,
  statusHarianDariSesi,
  statusHarianOrangTua,
  statusPembinaan,
  statusPersenHadir,
  statusSesiGuru,
  statusSesiOrangTua,
  tindakLanjutKeterlambatan,
} from "../src/lib/statusKehadiran.js";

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

describe("aksesAbsensi", () => {
  const mulaiSesi = new Date("2026-11-16T01:15:00Z"); // Senin 08:15 WIB

  it("dibuka 10 menit sebelum sesi", () => {
    expect(aksesAbsensi("2026-11-16", mulaiSesi, 10, new Date("2026-11-16T01:04:59Z"))).toBe("BELUM_DIBUKA");
    expect(aksesAbsensi("2026-11-16", mulaiSesi, 10, new Date("2026-11-16T01:05:00Z"))).toBe("TERBUKA");
  });

  it("masih bisa diubah sampai 23.59 WIB, lalu terkunci", () => {
    expect(aksesAbsensi("2026-11-16", mulaiSesi, 10, new Date("2026-11-16T16:59:00Z"))).toBe("TERBUKA"); // 23:59 WIB
    expect(aksesAbsensi("2026-11-16", mulaiSesi, 10, new Date("2026-11-16T17:00:00Z"))).toBe("TERKUNCI"); // 00:00 WIB besok
  });

  it("tanggal di masa depan belum dibuka", () => {
    expect(aksesAbsensi("2026-11-17", new Date("2026-11-17T01:15:00Z"), 10, new Date("2026-11-16T03:00:00Z"))).toBe("BELUM_DIBUKA");
  });
});

describe("tindakLanjutKeterlambatan", () => {
  it("≥ 3 arahan BK, ≥ 4 panggilan orang tua", () => {
    expect(tindakLanjutKeterlambatan(2)).toBeNull();
    expect(tindakLanjutKeterlambatan(3)).toBe("ARAHAN_BK");
    expect(tindakLanjutKeterlambatan(4)).toBe("PANGGILAN_ORTU");
    expect(tindakLanjutKeterlambatan(7)).toBe("PANGGILAN_ORTU");
  });
});

describe("status untuk orang tua", () => {
  it("status sesi: Menunggu bila belum dicatat; Hadir Terlambat bila sesi mulai sebelum jam tiba", () => {
    expect(statusSesiOrangTua(null, "07:15", null)).toBe("MENUNGGU");
    expect(statusSesiOrangTua("HADIR", "07:15", null)).toBe("HADIR");
    expect(statusSesiOrangTua("HADIR", "07:15", "07:18")).toBe("HADIR_TERLAMBAT");
    expect(statusSesiOrangTua("HADIR", "08:35", "07:18")).toBe("HADIR");
    expect(statusSesiOrangTua("ALFA", "07:15", "07:18")).toBe("ALFA");
  });

  it("status harian: prioritas biasa, Hadir + tercatat terlambat → Hadir Terlambat", () => {
    expect(statusHarianOrangTua(["HADIR", "HADIR"], true)).toBe("HADIR_TERLAMBAT");
    expect(statusHarianOrangTua(["HADIR", "HADIR"], false)).toBe("HADIR");
    expect(statusHarianOrangTua(["HADIR", "ALFA"], true)).toBe("ALFA");
    expect(statusHarianOrangTua([], true)).toBeNull();
  });

  it("dua jalur tidak sinkron bila ada Alfa padahal murid ada di sekolah", () => {
    expect(duaJalurSinkron(["HADIR", "HADIR"], true)).toBe(true);
    expect(duaJalurSinkron(["ALFA", "ALFA"], false)).toBe(true);
    expect(duaJalurSinkron(["HADIR", "ALFA"], false)).toBe(false);
    expect(duaJalurSinkron(["ALFA", "MENUNGGU"], true)).toBe(false);
  });
});
