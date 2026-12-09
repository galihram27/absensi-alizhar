import { afterEach, describe, expect, it, vi } from "vitest";

// env.ts membaca process.env saat dimuat, jadi modul dimuat ulang setiap test.
async function muatService(variabel: Record<string, string>) {
  vi.resetModules();
  vi.unstubAllEnvs();
  for (const [nama, nilai] of Object.entries(variabel)) vi.stubEnv(nama, nilai);
  return import("../src/modules/admin/sinkronisasi/sinkronisasi.service.js");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Fase 16 — sumber data sinkronisasi", () => {
  it("di luar produksi tanpa FILE_DATA_SINKRONISASI memakai file dummy", async () => {
    const service = await muatService({ NODE_ENV: "development", FILE_DATA_SINKRONISASI: "" });
    const data = (await service.ambilDataSumber()) as { murid: unknown[] };
    expect(data.murid.length).toBeGreaterThan(0);
  });

  it("produksi tanpa FILE_DATA_SINKRONISASI ditolak (data dummy tidak boleh masuk server sekolah)", async () => {
    const service = await muatService({ NODE_ENV: "production", FILE_DATA_SINKRONISASI: "" });
    await expect(service.ambilDataSumber()).rejects.toMatchObject({ status: 503 });
  });

  it("file yang diatur tetapi tidak ada → 503 dengan pesan jelas", async () => {
    const service = await muatService({ NODE_ENV: "production", FILE_DATA_SINKRONISASI: "/tidak/ada/data-sekolah.json" });
    await expect(service.ambilDataSumber()).rejects.toMatchObject({ status: 503, message: expect.stringMatching(/tidak ditemukan/) });
  });
});
