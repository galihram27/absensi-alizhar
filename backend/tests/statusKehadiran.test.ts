import { describe, expect, it } from "vitest";
import { persenHadir, statusHarianDariSesi, statusPersenHadir } from "../src/lib/statusKehadiran.js";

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
