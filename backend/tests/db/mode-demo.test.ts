import request from "supertest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keWaktuJakarta } from "../../src/lib/waktu.js";
import { ambilDashboard } from "../../src/modules/guru-ampu/dashboard/dashboard.service.js";
import * as absensi from "../../src/modules/guru-ampu/absensi/absensi.service.js";
import { alasanTidakBolehMencatat } from "../../src/modules/guru-piket/guru-piket.bersama.js";
import * as kehadiran from "../../src/modules/orang-tua/kehadiran/kehadiran.service.js";

// Sabtu & Minggu di luar data seed; semua pemanggilan di sini hanya membaca data.
const SABTU = "2026-12-12";
const SABTU_PAGI = keWaktuJakarta(SABTU, "06:00");
const SELASA_PAGI = keWaktuJakarta("2026-12-08", "06:00");
const JUMAT_LALU = "2026-12-04"; // sebelum SELASA_PAGI
const JUMAT_DEPAN = "2026-12-11"; // sesudah SELASA_PAGI

const app = createApp();
let idAkunGuruDemo: number;
let idGuruDemo: number;
let idAkunOrtuDemo: number;
let idAnakDemo: number;
let idJadwalJumat: number;
let jumlahJadwalJumatKelas: number;

function nyalakanModeDemo() {
  process.env.MODE_DEMO = "true";
}

afterEach(() => {
  process.env.MODE_DEMO = "false";
});

beforeAll(async () => {
  const guru = await prisma.guru.findFirstOrThrow({ where: { akun: { username: "demo.piket" } }, include: { kelasWali: true } });
  idAkunGuruDemo = guru.idAkun!;
  idGuruDemo = guru.id;
  const jadwalJumat = await prisma.jadwal.findFirstOrThrow({ where: { idGuru: guru.id, hari: "JUMAT" }, orderBy: { jamKeMulai: "asc" } });
  idJadwalJumat = jadwalJumat.id;

  const ortu = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000999" }, include: { anak: { include: { murid: true } } } });
  idAkunOrtuDemo = ortu.idAkun!;
  const anak = ortu.anak[0]!.murid;
  idAnakDemo = anak.id;
  jumlahJadwalJumatKelas = await prisma.jadwal.count({ where: { idKelas: anak.idKelas, hari: "JUMAT" } });
  // Akun penguji dibuat seed: wali kelas yang anaknya dimiliki orang tua demo.
  expect(guru.kelasWali.map((k) => k.id)).toContain(anak.idKelas);
});

describe("Fase 15 — data akun penguji", () => {
  it("demo.piket mengajar 4 sesi setiap hari Senin–Jumat, termasuk kelas perwaliannya", async () => {
    const jadwal = await prisma.jadwal.findMany({ where: { idGuru: idGuruDemo } });
    for (const hari of ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"]) {
      expect(jadwal.filter((j) => j.hari === hari)).toHaveLength(4);
    }
    const guru = await prisma.guru.findUniqueOrThrow({ where: { id: idGuruDemo }, include: { kelasWali: true } });
    expect(jadwal.some((j) => j.idKelas === guru.kelasWali[0]!.id)).toBe(true);
  });
});

describe("Fase 15 — mode demo mati (aturan asli)", () => {
  it("guru piket tidak boleh mencatat sebelum 07:00 / di luar hari piket", async () => {
    expect(await alasanTidakBolehMencatat(idGuruDemo, SELASA_PAGI)).toMatch(/setelah pukul 07:00/);
    expect(await alasanTidakBolehMencatat(idGuruDemo, SABTU_PAGI)).toMatch(/bukan jadwal piket/);
  });

  it("jadwal Jumat tidak bisa diisi pada hari Sabtu; Sabtu tanpa jadwal untuk orang tua", async () => {
    await expect(absensi.ambil(idAkunGuruDemo, idJadwalJumat, SABTU, SABTU_PAGI)).rejects.toMatchObject({ status: 400 });
    const hasil = await kehadiran.ambil(idAkunOrtuDemo, idAnakDemo, SABTU, SABTU_PAGI);
    expect(hasil.hariSekolah).toBe(false);
  });

  it("absensi tanggal yang sudah lewat terkunci", async () => {
    const sesi = await absensi.ambil(idAkunGuruDemo, idJadwalJumat, JUMAT_LALU, SELASA_PAGI);
    expect(sesi.akses).toBe("TERKUNCI");
  });

  it("profil tidak menandai mode demo", async () => {
    const res = await request(app).get("/api/auth/me").set("Cookie", `token=${buatToken({ sub: idAkunGuruDemo, role: "GURU" }, false)}`);
    expect(res.body.modeDemo).toBe(false);
  });
});

describe("Fase 15 — mode demo menyala", () => {
  it("guru piket boleh mencatat kapan saja", async () => {
    nyalakanModeDemo();
    expect(await alasanTidakBolehMencatat(idGuruDemo, SELASA_PAGI)).toBeNull();
    expect(await alasanTidakBolehMencatat(idGuruDemo, SABTU_PAGI)).toBeNull();
  });

  it("Sabtu memakai jadwal Jumat: sesi tampil hari ini dan absensi bisa dibuka sebelum jamnya", async () => {
    nyalakanModeDemo();
    const dashboard = await ambilDashboard(idAkunGuruDemo, SABTU_PAGI);
    expect(dashboard.sesiHariIni.length).toBeGreaterThan(0);
    expect(dashboard.sesiHariIni.every((s) => s.hari === "JUMAT" && s.tanggal === SABTU)).toBe(true);

    const sesi = await absensi.ambil(idAkunGuruDemo, idJadwalJumat, SABTU, SABTU_PAGI);
    expect(sesi.akses).toBe("TERBUKA");
  });

  it("absensi tanggal yang sudah lewat dibuka, tanggal mendatang tetap belum dibuka", async () => {
    nyalakanModeDemo();
    const lewat = await absensi.ambil(idAkunGuruDemo, idJadwalJumat, JUMAT_LALU, SELASA_PAGI);
    expect(lewat.akses).toBe("TERBUKA");
    await expect(absensi.ambil(idAkunGuruDemo, idJadwalJumat, JUMAT_DEPAN, SELASA_PAGI)).rejects.toMatchObject({ status: 403 });
  });

  it("orang tua melihat jadwal Jumat pada hari Sabtu", async () => {
    nyalakanModeDemo();
    const hasil = await kehadiran.ambil(idAkunOrtuDemo, idAnakDemo, SABTU, SABTU_PAGI);
    expect(hasil.hariSekolah).toBe(true);
    expect(hasil.jumlahSesi).toBe(jumlahJadwalJumatKelas);
  });

  it("profil memuat modeDemo; ganti password ditolak agar akun bersama tidak terkunci", async () => {
    nyalakanModeDemo();
    const cookie = `token=${buatToken({ sub: idAkunGuruDemo, role: "GURU" }, false)}`;
    const profil = await request(app).get("/api/auth/me").set("Cookie", cookie);
    expect(profil.body.modeDemo).toBe(true);

    const ganti = await request(app)
      .post("/api/auth/change-password")
      .set("Cookie", cookie)
      .send({ passwordLama: "Demo123!", passwordBaru: "DemoBaru123!" });
    expect(ganti.status).toBe(403);
  });
});

describe("Akun penguji terlindungi di server demo", () => {
  let cookieAdminDemo: string;
  let idOrtuDemo: number;

  beforeAll(async () => {
    const adminDemo = await prisma.akun.findFirstOrThrow({ where: { username: "demo.admin" } });
    cookieAdminDemo = `token=${buatToken({ sub: adminDemo.id, role: "ADMIN" }, false)}`;
    const ortu = await prisma.orangTua.findFirstOrThrow({ where: { nik: "3171000000000999" } });
    idOrtuDemo = ortu.id;
  });

  it("demo.admin bisa login dengan password demo", async () => {
    const res = await request(app).post("/api/auth/login").send({ identifier: "demo.admin", password: "Demo123!" });
    expect(res.status).toBe(200);
  });

  it("reset password, nonaktifkan, ganti username, dan hapus akun penguji ditolak", async () => {
    nyalakanModeDemo();
    const reset = await request(app).post(`/api/admin/akun/${idAkunGuruDemo}/reset-password`).set("Cookie", cookieAdminDemo);
    expect(reset.status).toBe(403);
    expect(reset.body.message).toBe("Akun penguji tidak bisa diubah di server demo.");

    const nonaktif = await request(app).patch(`/api/admin/akun/${idAkunOrtuDemo}`).set("Cookie", cookieAdminDemo).send({ status: "NONAKTIF" });
    expect(nonaktif.status).toBe(403);

    const ganti = await request(app).patch(`/api/admin/akun/${idAkunGuruDemo}`).set("Cookie", cookieAdminDemo).send({ username: "demo.lain" });
    expect(ganti.status).toBe(403);

    const hapus = await request(app).delete(`/api/admin/akun/${idAkunGuruDemo}`).set("Cookie", cookieAdminDemo);
    expect(hapus.status).toBe(403);

    const akunTetap = await prisma.akun.findUniqueOrThrow({ where: { id: idAkunGuruDemo } });
    expect(akunTetap).toMatchObject({ username: "demo.piket", status: "AKTIF", harusGantiPassword: false });
    expect((await prisma.akun.findUniqueOrThrow({ where: { id: idAkunOrtuDemo } })).status).toBe("AKTIF");
  });

  it("NIK orang tua penguji tidak bisa diganti dan datanya tidak bisa dihapus", async () => {
    nyalakanModeDemo();
    const ubahNik = await request(app).patch(`/api/admin/orang-tua/${idOrtuDemo}`).set("Cookie", cookieAdminDemo).send({ nik: "3171000000000998" });
    expect(ubahNik.status).toBe(403);
    const hapus = await request(app).delete(`/api/admin/orang-tua/${idOrtuDemo}`).set("Cookie", cookieAdminDemo);
    expect(hapus.status).toBe(403);
    expect((await prisma.orangTua.findUniqueOrThrow({ where: { id: idOrtuDemo } })).nik).toBe("3171000000000999");
  });
});
