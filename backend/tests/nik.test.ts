import { describe, expect, it } from "vitest";
import { adalahFormatNik, samarkanNik } from "../src/lib/nik.js";

describe("lib/nik", () => {
  it("mengenali NIK hanya bila tepat 16 digit angka", () => {
    expect(adalahFormatNik("3171000000000001")).toBe(true);
    expect(adalahFormatNik("317100000000001")).toBe(false); // 15 digit
    expect(adalahFormatNik("31710000000000012")).toBe(false); // 17 digit
    expect(adalahFormatNik("31710000000000a1")).toBe(false);
    expect(adalahFormatNik("guru.budi")).toBe(false);
  });

  it("menyamarkan NIK: 4 digit awal & akhir terlihat", () => {
    expect(samarkanNik("3171000000000001")).toBe("3171********0001");
  });
});
