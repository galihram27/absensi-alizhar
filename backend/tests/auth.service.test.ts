import bcrypt from "bcrypt";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/modules/auth/auth.repository.js", () => ({
  cariAkunDenganNik: vi.fn(),
  cariAkunDenganUsername: vi.fn(),
  cariAkunDenganId: vi.fn(),
  ambilProfil: vi.fn(),
  perbaruiTerakhirLogin: vi.fn(),
  perbaruiPassword: vi.fn(),
  guruPunyaJadwalPiket: vi.fn(),
}));
vi.mock("../src/modules/umum/log-aktivitas.repository.js", () => ({ catatAktivitas: vi.fn() }));

const repo = await import("../src/modules/auth/auth.repository.js");
const { catatAktivitas } = await import("../src/modules/umum/log-aktivitas.repository.js");
const service = await import("../src/modules/auth/auth.service.js");

let hash: string;
beforeAll(async () => {
  hash = await bcrypt.hash("Rahasia123!", 4);
});

const akunGuru = () => ({ id: 2, username: "guru.budi", passwordHash: hash, role: "GURU" as const, status: "AKTIF" as const });
const akunOrtu = () => ({ id: 3, username: null, passwordHash: hash, role: "ORANG_TUA" as const, status: "AKTIF" as const });
const profilGuru = {
  id: 2,
  username: "guru.budi",
  role: "GURU" as const,
  status: "AKTIF" as const,
  harusGantiPassword: false,
  admin: null,
  orangTua: null,
  guru: {
    nama: "Budi Santoso, S.Pd.",
    nip: "197704062003121001",
    jadwal: [{ mapel: { namaMapel: "Matematika" } }, { mapel: { namaMapel: "Matematika" } }],
    jadwalPiket: [{ hari: "SENIN" as const }, { hari: "RABU" as const }],
    kelasWali: [{ namaKelas: "7A" }],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repo.ambilProfil).mockResolvedValue(profilGuru as never);
});

describe("authService.login", () => {
  it("identifier 16 digit dicari sebagai NIK, selain itu sebagai username", async () => {
    vi.mocked(repo.cariAkunDenganNik).mockResolvedValue(akunOrtu());
    await service.login({ identifier: "3171000000000001", password: "Rahasia123!", ingatPerangkat: false });
    expect(repo.cariAkunDenganNik).toHaveBeenCalledWith("3171000000000001");
    expect(repo.cariAkunDenganUsername).not.toHaveBeenCalled();

    vi.mocked(repo.cariAkunDenganUsername).mockResolvedValue(akunGuru());
    await service.login({ identifier: "  Guru.Budi ", password: "Rahasia123!", ingatPerangkat: false });
    expect(repo.cariAkunDenganUsername).toHaveBeenCalledWith("Guru.Budi");
  });

  it("sukses: memperbarui terakhir login, mencatat log, mengembalikan token & profil", async () => {
    vi.mocked(repo.cariAkunDenganUsername).mockResolvedValue(akunGuru());
    const sekarang = new Date("2026-11-16T00:30:00Z"); // Senin 07:30 WIB
    const hasil = await service.login({ identifier: "guru.budi", password: "Rahasia123!", ingatPerangkat: false }, sekarang);
    expect(hasil.token).toEqual(expect.any(String));
    expect(hasil.profil).toMatchObject({ nama: "Budi Santoso, S.Pd.", isGuruPiketHariIni: true, isWaliKelas: true });
    expect(hasil.profil.guru?.mapel).toEqual(["Matematika"]);
    expect(repo.perbaruiTerakhirLogin).toHaveBeenCalledWith(2, sekarang);
    expect(catatAktivitas).toHaveBeenCalledWith(expect.objectContaining({ jenis: "LOGIN", idAkun: 2 }));
  });

  it("akun tidak ditemukan atau password salah → 401 dengan pesan generik", async () => {
    vi.mocked(repo.cariAkunDenganUsername).mockResolvedValue(null);
    await expect(service.login({ identifier: "tidak.ada", password: "x", ingatPerangkat: false })).rejects.toMatchObject({
      status: 401,
      message: "Username/NIK atau password salah.",
    });
    vi.mocked(repo.cariAkunDenganUsername).mockResolvedValue(akunGuru());
    await expect(service.login({ identifier: "guru.budi", password: "salah", ingatPerangkat: false })).rejects.toMatchObject({
      status: 401,
      message: "Username/NIK atau password salah.",
    });
    expect(repo.perbaruiTerakhirLogin).not.toHaveBeenCalled();
  });

  it("akun nonaktif dengan password benar → 403", async () => {
    vi.mocked(repo.cariAkunDenganUsername).mockResolvedValue({ ...akunGuru(), status: "NONAKTIF" });
    await expect(service.login({ identifier: "guru.budi", password: "Rahasia123!", ingatPerangkat: false })).rejects.toMatchObject({
      status: 403,
    });
  });

  it("isGuruPiketHariIni false di hari yang bukan jadwal piket", async () => {
    const selasa = new Date("2026-11-17T01:00:00Z");
    const profil = await service.ambilProfil(2, selasa);
    expect(profil.isGuruPiket).toBe(true);
    expect(profil.isGuruPiketHariIni).toBe(false);
  });
});

describe("authService.gantiPassword", () => {
  it("password lama salah → 400", async () => {
    vi.mocked(repo.cariAkunDenganId).mockResolvedValue(akunGuru());
    await expect(service.gantiPassword(2, { passwordLama: "salah", passwordBaru: "BaruSekali1" })).rejects.toMatchObject({ status: 400 });
    expect(repo.perbaruiPassword).not.toHaveBeenCalled();
  });

  it("password lama benar → hash baru disimpan (bukan plaintext)", async () => {
    vi.mocked(repo.cariAkunDenganId).mockResolvedValue(akunGuru());
    await service.gantiPassword(2, { passwordLama: "Rahasia123!", passwordBaru: "BaruSekali1" });
    const [, hashBaru] = vi.mocked(repo.perbaruiPassword).mock.calls[0]!;
    expect(hashBaru).not.toBe("BaruSekali1");
    expect(await bcrypt.compare("BaruSekali1", hashBaru)).toBe(true);
  });
});
