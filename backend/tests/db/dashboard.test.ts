import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { persenHadir, statusHarianDariSesi, type StatusHarian } from "../../src/lib/statusKehadiran.js";
import { ambilDashboard } from "../../src/modules/admin/dashboard/dashboard.service.js";

const app = createApp();

async function login(identifier: string, password: string) {
  const res = await request(app).post("/api/auth/login").send({ identifier, password });
  return (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;
}

describe("Fase 5 — dashboard admin", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET /api/admin/dashboard: hanya ADMIN", async () => {
    expect((await request(app).get("/api/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/admin/dashboard").set("Cookie", await login("guru.budi", "Guru123!"))).status).toBe(403);
    const res = await request(app).get("/api/admin/dashboard").set("Cookie", await login("admin", "Admin123!"));
    expect(res.status).toBe(200);
    expect(res.body.kehadiranPerJenjang.map((k: { tingkat: number }) => k.tingkat)).toEqual([7, 8, 9]);
  });

  it("jumlah kelas & siswa aktif per tingkat sesuai DB", async () => {
    const hasil = await ambilDashboard();
    for (const j of hasil.kehadiranPerJenjang) {
      expect(j.jumlahKelas).toBe(await prisma.kelas.count({ where: { tingkat: j.tingkat } }));
      expect(j.jumlahSiswa).toBe(await prisma.murid.count({ where: { aktif: true, kelas: { tingkat: j.tingkat } } }));
    }
  });

  it("persen hadir per tingkat = hitungan manual dari absensi_pelajaran (hari sekolah terakhir di seed)", async () => {
    const terakhir = await prisma.absensiPelajaran.findFirstOrThrow({ orderBy: { tanggal: "desc" } });
    const tanggal = terakhir.tanggal.toISOString().slice(0, 10);
    const hasil = await ambilDashboard(new Date(`${tanggal}T05:00:00Z`)); // 12:00 WIB

    const rows = await prisma.absensiPelajaran.findMany({
      where: { tanggal: terakhir.tanggal, murid: { aktif: true } },
      select: { idMurid: true, status: true, murid: { select: { kelas: { select: { tingkat: true } } } } },
    });
    const perMurid = new Map<number, { tingkat: number; status: StatusHarian[] }>();
    for (const r of rows) {
      const m = perMurid.get(r.idMurid) ?? { tingkat: r.murid.kelas.tingkat, status: [] };
      m.status.push(r.status);
      perMurid.set(r.idMurid, m);
    }
    for (const j of hasil.kehadiranPerJenjang) {
      const murid = [...perMurid.values()].filter((m) => m.tingkat === j.tingkat);
      const hadir = murid.filter((m) => statusHarianDariSesi(m.status) === "HADIR").length;
      expect(j.jumlahTercatat).toBe(murid.length);
      expect(j.persenHadir).toBe(persenHadir(hadir, murid.length));
    }
  });

  it("hari tanpa absensi → persen null & status BELUM_ADA_DATA", async () => {
    const hasil = await ambilDashboard(new Date("2026-01-04T05:00:00Z")); // hari Minggu di luar data seed
    for (const j of hasil.kehadiranPerJenjang) {
      expect(j.persenHadir).toBeNull();
      expect(j.status).toBe("BELUM_ADA_DATA");
    }
  });

  it("aktivitas terbaru: maks 5, urut terbaru, tanpa LOGIN & aksi atas akun sendiri, punya nama pelaku", async () => {
    const { aktivitasTerbaru } = await ambilDashboard();
    expect(aktivitasTerbaru.length).toBeLessThanOrEqual(5);
    expect(aktivitasTerbaru.every((a) => a.jenis !== "LOGIN")).toBe(true);
    const waktu = aktivitasTerbaru.map((a) => new Date(a.waktu).getTime());
    expect([...waktu].sort((a, b) => b - a)).toEqual(waktu);
    expect(aktivitasTerbaru.every((a) => typeof a.pelaku === "string" && a.pelaku.length > 0)).toBe(true);
  });

  it("sinkronisasi terakhir dari log", async () => {
    const { sinkronisasiTerakhir } = await ambilDashboard();
    expect(sinkronisasiTerakhir).toMatchObject({ status: "SUKSES", pesan: expect.any(String) });
  });
});
