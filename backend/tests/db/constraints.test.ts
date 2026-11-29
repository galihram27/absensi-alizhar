import { Prisma } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../../src/lib/prisma.js";

// Butuh database berisi data seed: jalankan `npm run db:reset` lalu `npm run test:db`.

function kodeError(err: unknown): string | undefined {
  return err instanceof Prisma.PrismaClientKnownRequestError ? err.code : undefined;
}

async function harusGagalUnik(aksi: () => Promise<unknown>) {
  const err = await aksi().then(
    () => null,
    (e: unknown) => e,
  );
  expect(err, "insert duplikat seharusnya ditolak").not.toBeNull();
  expect(kodeError(err)).toBe("P2002"); // Unique constraint failed
}

describe("Constraint UNIQUE", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("NIS murid duplikat ditolak", async () => {
    const murid = await prisma.murid.findFirstOrThrow();
    await harusGagalUnik(() =>
      prisma.murid.create({ data: { nis: murid.nis, nama: "Duplikat Uji", idKelas: murid.idKelas } }),
    );
  });

  it("NIK orang tua duplikat ditolak", async () => {
    const ortu = await prisma.orangTua.findFirstOrThrow();
    await harusGagalUnik(() => prisma.orangTua.create({ data: { nik: ortu.nik, nama: "Duplikat Uji" } }));
  });

  it("pasangan orang_tua_murid duplikat ditolak", async () => {
    const relasi = await prisma.orangTuaMurid.findFirstOrThrow();
    await harusGagalUnik(() =>
      prisma.orangTuaMurid.create({ data: { idOrangTua: relasi.idOrangTua, idMurid: relasi.idMurid } }),
    );
  });

  it("username akun duplikat ditolak", async () => {
    await harusGagalUnik(() =>
      prisma.akun.create({ data: { username: "admin", passwordHash: "x", role: "ADMIN" } }),
    );
  });

  it("data seed sesuai rencana", async () => {
    const [kelas, muridAktif, admin, ortuDemo] = await Promise.all([
      prisma.kelas.count(),
      prisma.murid.count({ where: { aktif: true } }),
      prisma.akun.findUnique({ where: { username: "admin" } }),
      prisma.orangTua.findUnique({ where: { nik: "3171000000000001" }, include: { anak: true, akun: true } }),
    ]);
    expect(kelas).toBe(27);
    expect(muridAktif).toBe(330);
    expect(admin?.passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt, bukan plaintext
    expect(ortuDemo?.anak.length).toBe(2);
    expect(ortuDemo?.akun?.role).toBe("ORANG_TUA");
  });
});
