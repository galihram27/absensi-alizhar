import { describe, expect, it } from "vitest";
import { rentangBulan, seninPekanItu, tanggalPadaPekan } from "../src/lib/waktu.js";

describe("lib/waktu", () => {
  it("rentangBulan: hari terakhir sesuai bulan (termasuk kabisat)", () => {
    expect(rentangBulan("2026-11")).toEqual({ dari: "2026-11-01", sampai: "2026-11-30" });
    expect(rentangBulan("2026-12")).toEqual({ dari: "2026-12-01", sampai: "2026-12-31" });
    expect(rentangBulan("2028-02")).toEqual({ dari: "2028-02-01", sampai: "2028-02-29" });
  });

  it("seninPekanItu & tanggalPadaPekan", () => {
    expect(seninPekanItu("2026-11-16")).toBe("2026-11-16"); // Senin
    expect(seninPekanItu("2026-11-22")).toBe("2026-11-16"); // Minggu
    expect(tanggalPadaPekan("2026-11-16", "JUMAT")).toBe("2026-11-20");
  });
});
