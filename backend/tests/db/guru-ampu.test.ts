import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keTanggalDb } from "../../src/lib/waktu.js";
import { ambilDashboard } from "../../src/modules/guru-ampu/dashboard/dashboard.service.js";

const app = createApp();
// Senin lampau di luar rentang data seed; record test dibersihkan di afterAll.
const TANGGAL_UJI = "2026-03-09";
const PUKUL_10_TANGGAL_UJI = new Date(`${TANGGAL_UJI}T10:00:00+07:00`);

let akunBudi: { id: number; idGuru: number };
let cookieBudi: string;

async function hapusDataUji() {
  await prisma.absensiPelajaran.deleteMany({ where: { tanggal: keTanggalDb(TANGGAL_UJI) } });
}

beforeAll(async () => {
  // Token dibuat langsung agar test tidak bergantung pada password demo (bisa diubah saat uji manual).
  const guru = await prisma.guru.findFirstOrThrow({ where: { akun: { username: "guru.budi" } } });
  akunBudi = { id: guru.idAkun!, idGuru: guru.id };
  cookieBudi = `token=${buatToken({ sub: akunBudi.id, role: "GURU" }, false)}`;
  await hapusDataUji();
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

describe("Fase 10 — akses", () => {
  it("tanpa login 401; admin 403", async () => {
    expect((await request(app).get("/api/guru/dashboard")).status).toBe(401);
    const admin = await prisma.akun.findFirstOrThrow({ where: { role: "ADMIN" } });
    const cookieAdmin = `token=${buatToken({ sub: admin.id, role: "ADMIN" }, false)}`;
    expect((await request(app).get("/api/guru/jadwal").set("Cookie", cookieAdmin)).status).toBe(403);
  });

  it("hari tidak valid → 400", async () => {
    expect((await request(app).get("/api/guru/jadwal").query({ hari: "MINGGU" }).set("Cookie", cookieBudi)).status).toBe(400);
  });
});

describe("Fase 10 — jadwal guru.budi sesuai seed", () => {
  it("jadwal sepekan = jadwal di DB, hanya milik guru.budi", async () => {
    const res = await request(app).get("/api/guru/jadwal").set("Cookie", cookieBudi);
    expect(res.status).toBe(200);
    const jadwalDb = await prisma.jadwal.findMany({ where: { idGuru: akunBudi.idGuru }, select: { id: true } });
    const idDariApi = res.body.sesi.map((s: { idJadwal: number }) => s.idJadwal).sort((a: number, b: number) => a - b);
    expect(idDariApi).toEqual(jadwalDb.map((j) => j.id).sort((a, b) => a - b));
    expect(res.body.sesi.every((s: { mapel: { nama: string } }) => s.mapel.nama === "Matematika")).toBe(true);
  });

  it("filter hari Rabu hanya mengembalikan sesi Rabu", async () => {
    const res = await request(app).get("/api/guru/jadwal").query({ hari: "RABU" }).set("Cookie", cookieBudi);
    expect(res.body.sesi.length).toBe(await prisma.jadwal.count({ where: { idGuru: akunBudi.idGuru, hari: "RABU" } }));
    expect(res.body.sesi.every((s: { hari: string }) => s.hari === "RABU")).toBe(true);
  });

  it("dashboard: kelas diampu & jumlah siswa sesuai DB", async () => {
    const res = await request(app).get("/api/guru/dashboard").set("Cookie", cookieBudi);
    expect(res.status).toBe(200);
    const jadwalDb = await prisma.jadwal.findMany({ where: { idGuru: akunBudi.idGuru }, distinct: ["idKelas"], select: { idKelas: true } });
    const idKelas = jadwalDb.map((j) => j.idKelas);
    expect(res.body.kelasDiampu.jumlahRombel).toBe(idKelas.length);
    expect(res.body.kelasDiampu.jumlahSiswa).toBe(await prisma.murid.count({ where: { aktif: true, idKelas: { in: idKelas } } }));
  });
});

describe("Fase 10 — Absensi Belum Diisi (jam tiruan, data nyata)", () => {
  it("menghitung sesi yang sudah mulai tanpa record; berkurang setelah sesi diabsen", async () => {
    const sebelum = await ambilDashboard(akunBudi.id, PUKUL_10_TANGGAL_UJI);
    const sesiSudahMulai = sebelum.sesiHariIni.filter((s) => s.jamMulai <= "10:00");
    expect(sesiSudahMulai.length).toBeGreaterThan(0);
    expect(sebelum.absensiBelumDiisi).toHaveLength(sesiSudahMulai.length);

    // Isi presensi sesi pertama hari itu untuk satu murid → sesi itu menjadi SELESAI.
    const sesiPertama = sesiSudahMulai[0]!;
    const murid = await prisma.murid.findFirstOrThrow({ where: { idKelas: sesiPertama.kelas.id, aktif: true } });
    await prisma.absensiPelajaran.create({
      data: { idMurid: murid.id, idJadwal: sesiPertama.idJadwal, tanggal: keTanggalDb(TANGGAL_UJI), status: "HADIR", idGuruPencatat: akunBudi.idGuru },
    });

    const sesudah = await ambilDashboard(akunBudi.id, PUKUL_10_TANGGAL_UJI);
    expect(sesudah.absensiBelumDiisi).toHaveLength(sesiSudahMulai.length - 1);
    expect(sesudah.sesiHariIni.find((s) => s.idJadwal === sesiPertama.idJadwal)?.status).toBe("SELESAI");
  });
});
