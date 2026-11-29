import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/modules/admin/akun/akun.repository.js", () => ({
  cariById: vi.fn(),
  hitungAdminAktif: vi.fn(),
  hapus: vi.fn(),
  perbarui: vi.fn(),
}));
vi.mock("../src/modules/umum/log-aktivitas.repository.js", () => ({ catatAktivitas: vi.fn() }));

const repo = await import("../src/modules/admin/akun/akun.repository.js");
const service = await import("../src/modules/admin/akun/akun.service.js");

function akunAdmin(id: number) {
  return {
    id,
    username: `admin${id}`,
    role: "ADMIN" as const,
    status: "AKTIF" as const,
    terakhirLogin: null,
    harusGantiPassword: false,
    admin: { nama: `Admin ${id}` },
    guru: null,
    orangTua: null,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("akunService — admin aktif terakhir", () => {
  // Dalam praktik, pelaku juga admin aktif sehingga kondisi ini dicegah juga oleh aturan "akun sendiri";
  // test ini memastikan pengaman lapis kedua tetap bekerja.
  it("menghapus/menonaktifkan admin aktif terakhir ditolak (422)", async () => {
    vi.mocked(repo.cariById).mockResolvedValue(akunAdmin(2) as never);
    vi.mocked(repo.hitungAdminAktif).mockResolvedValue(1);

    await expect(service.hapus(2, 99)).rejects.toMatchObject({ status: 422, message: "Tidak dapat menghapus admin aktif terakhir." });
    await expect(service.ubah(2, { status: "NONAKTIF" }, 99)).rejects.toMatchObject({ status: 422 });
    expect(repo.hapus).not.toHaveBeenCalled();
    expect(repo.perbarui).not.toHaveBeenCalled();
  });

  it("boleh menghapus admin lain bila masih ada admin aktif lain", async () => {
    vi.mocked(repo.cariById).mockResolvedValue(akunAdmin(2) as never);
    vi.mocked(repo.hitungAdminAktif).mockResolvedValue(2);
    await service.hapus(2, 99);
    expect(repo.hapus).toHaveBeenCalledWith(2);
  });
});
