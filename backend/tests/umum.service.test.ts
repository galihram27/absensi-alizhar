import { describe, expect, it } from "vitest";
import { hitungPekanKe } from "../src/modules/umum/umum.service.js";

describe("hitungPekanKe", () => {
  it("hari pertama semester = pekan 1, hari ke-8 = pekan 2", () => {
    expect(hitungPekanKe("2026-07-13", "2026-07-13", "2026-12-18")).toBe(1);
    expect(hitungPekanKe("2026-07-19", "2026-07-13", "2026-12-18")).toBe(1);
    expect(hitungPekanKe("2026-07-20", "2026-07-13", "2026-12-18")).toBe(2);
    expect(hitungPekanKe("2026-11-16", "2026-07-13", "2026-12-18")).toBe(19);
  });

  it("di luar rentang semester → null", () => {
    expect(hitungPekanKe("2026-07-12", "2026-07-13", "2026-12-18")).toBeNull();
    expect(hitungPekanKe("2026-12-19", "2026-07-13", "2026-12-18")).toBeNull();
  });
});
