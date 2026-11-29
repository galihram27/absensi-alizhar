import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

const app = createApp();

async function login(identifier: string, password: string) {
  const res = await request(app).post("/api/auth/login").send({ identifier, password });
  expect(res.status).toBe(200);
  return (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;
}

describe("Fase 4 — endpoint umum", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET /api/publik/ringkasan tanpa login: jumlah siswa aktif & label T.A.", async () => {
    const res = await request(app).get("/api/publik/ringkasan");
    expect(res.status).toBe(200);
    expect(res.body.jumlahSiswaAktif).toBe(await prisma.murid.count({ where: { aktif: true } }));
    expect(res.body.tahunAjaran.label).toMatch(/^T\.A\. \d{4}\/\d{4} • Semester (Ganjil|Genap)$/);
  });

  it("GET /api/tahun-ajaran/aktif butuh login", async () => {
    expect((await request(app).get("/api/tahun-ajaran/aktif")).status).toBe(401);
    const cookie = await login("guru.budi", "Guru123!");
    const res = await request(app).get("/api/tahun-ajaran/aktif").set("Cookie", cookie);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nama: "2026/2027", tanggalMulai: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });

  describe("notifikasi", () => {
    it("tanpa login → 401", async () => {
      expect((await request(app).get("/api/notifikasi")).status).toBe(401);
    });

    it("hanya notifikasi milik akun sendiri; jumlah belum dibaca sesuai DB", async () => {
      const cookie = await login("3171000000000001", "OrangTua123!");
      const akun = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" } });
      const res = await request(app).get("/api/notifikasi?limit=50").set("Cookie", cookie);
      expect(res.status).toBe(200);
      const milikSendiri = await prisma.notifikasi.count({ where: { idAkun: akun.idAkun! } });
      expect(res.body.data).toHaveLength(Math.min(milikSendiri, 50));
      expect(res.body.jumlahBelumDibaca).toBe(
        await prisma.notifikasi.count({ where: { idAkun: akun.idAkun!, sudahDibaca: false } }),
      );
    });

    it("tidak bisa menandai notifikasi milik akun lain (404)", async () => {
      const budi = await prisma.akun.findUniqueOrThrow({ where: { username: "guru.budi" } });
      const milikOrangLain = await prisma.notifikasi.findFirstOrThrow({ where: { idAkun: { not: budi.id } } });
      const cookie = await login("guru.budi", "Guru123!");
      const res = await request(app).patch(`/api/notifikasi/${milikOrangLain.id}/baca`).set("Cookie", cookie);
      expect(res.status).toBe(404);
      const tetap = await prisma.notifikasi.findUniqueOrThrow({ where: { id: milikOrangLain.id } });
      expect(tetap.sudahDibaca).toBe(milikOrangLain.sudahDibaca);
    });

    it("tandai satu & semua dibaca (dikembalikan setelah test)", async () => {
      const budi = await prisma.akun.findUniqueOrThrow({ where: { username: "guru.budi" } });
      const awal = await prisma.notifikasi.findMany({ where: { idAkun: budi.id }, select: { id: true, sudahDibaca: true } });
      const cookie = await login("guru.budi", "Guru123!");
      try {
        const belum = awal.find((n) => !n.sudahDibaca);
        if (belum) {
          expect((await request(app).patch(`/api/notifikasi/${belum.id}/baca`).set("Cookie", cookie)).status).toBe(200);
        }
        const semua = await request(app).patch("/api/notifikasi/baca-semua").set("Cookie", cookie);
        expect(semua.status).toBe(200);
        const sisa = await request(app).get("/api/notifikasi?belumDibaca=true").set("Cookie", cookie);
        expect(sisa.body.jumlahBelumDibaca).toBe(0);
        expect(sisa.body.data).toHaveLength(0);
      } finally {
        for (const n of awal) await prisma.notifikasi.update({ where: { id: n.id }, data: { sudahDibaca: n.sudahDibaca } });
      }
    });

    it("id tidak valid → 400", async () => {
      const cookie = await login("guru.budi", "Guru123!");
      expect((await request(app).patch("/api/notifikasi/abc/baca").set("Cookie", cookie)).status).toBe(400);
    });
  });
});
