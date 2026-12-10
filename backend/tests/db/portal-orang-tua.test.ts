import type { StatusPelajaran } from "@prisma/client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keJamDb, keTanggalDb, keWaktuJakarta, rentangBulan, tanggalHariIni } from "../../src/lib/waktu.js";
import * as dashboard from "../../src/modules/orang-tua/dashboard/dashboard.service.js";
import * as kehadiran from "../../src/modules/orang-tua/kehadiran/kehadiran.service.js";

const app = createApp();
// April 2026 di luar rentang data seed; data uji anak demo bulan itu dibersihkan di afterAll.
const BULAN_UJI = "2026-04";
const SENIN = "2026-04-13";
const SELASA = "2026-04-14";
const RABU = "2026-04-15";

let cookieOrtuDemo: string;
let idAkunOrtuDemo: number;
let idAnak: number;
let idAnakLain: number;
let idMuridBukanAnak: number;

async function hapusDataUji() {
  const { dari, sampai } = rentangBulan(BULAN_UJI);
  const tanggal = { gte: keTanggalDb(dari), lte: keTanggalDb(sampai) };
  await prisma.absensiPelajaran.deleteMany({ where: { idMurid: idAnak, tanggal } });
  await prisma.absensiHarian.deleteMany({ where: { idMurid: idAnak, tanggal } });
}

/** Isi presensi semua jadwal rombel anak pada satu tanggal; `statusSesi(i)` = status sesi ke-i. */
async function isiPresensi(tanggal: string, hari: "SENIN" | "SELASA" | "RABU", statusSesi: (i: number) => StatusPelajaran) {
  const murid = await prisma.murid.findUniqueOrThrow({ where: { id: idAnak } });
  const jadwal = await prisma.jadwal.findMany({ where: { idKelas: murid.idKelas, hari }, orderBy: { jamKeMulai: "asc" } });
  await prisma.absensiPelajaran.createMany({
    data: jadwal.map((j, i) => ({
      idMurid: idAnak,
      idJadwal: j.id,
      tanggal: keTanggalDb(tanggal),
      status: statusSesi(i),
      idGuruPencatat: j.idGuru,
      waktuSubmit: keWaktuJakarta(tanggal, "13:00"),
    })),
  });
  return jadwal.length;
}

beforeAll(async () => {
  const demo = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" }, include: { anak: { orderBy: { idMurid: "asc" } } } });
  idAkunOrtuDemo = demo.idAkun!;
  cookieOrtuDemo = `token=${buatToken({ sub: idAkunOrtuDemo, role: "ORANG_TUA" }, false)}`;
  idAnak = demo.anak[0]!.idMurid;
  idAnakLain = demo.anak[1]!.idMurid;
  const bukanAnak = await prisma.murid.findFirstOrThrow({ where: { id: { notIn: demo.anak.map((a) => a.idMurid) } } });
  idMuridBukanAnak = bukanAnak.id;

  await hapusDataUji();
  const guruPiket = await prisma.guru.findFirstOrThrow({ where: { jadwalPiket: { some: { hari: "SENIN" } } } });
  // Senin: hadir semua, tetapi tiba 07:20 → sesi pertama (07:15) Hadir Terlambat.
  await isiPresensi(SENIN, "SENIN", () => "HADIR");
  await prisma.absensiHarian.create({
    data: {
      idMurid: idAnak,
      idGuruPiket: guruPiket.id,
      tanggal: keTanggalDb(SENIN),
      jamDatang: keJamDb("07:20"),
      pembinaanMulai: keWaktuJakarta(SENIN, "07:20"),
    },
  });
  // Selasa: izin seharian. Rabu: sesi kedua Alfa (bolos).
  await isiPresensi(SELASA, "SELASA", () => "IZIN");
  await isiPresensi(RABU, "RABU", (i) => (i === 1 ? "ALFA" : "HADIR"));
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

describe("Fase 13 — akses orang tua", () => {
  it("daftar anak berisi 2 anak demo beserta kelas & wali kelas", async () => {
    const res = await request(app).get("/api/orang-tua/anak").set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    expect(res.body.map((a: { id: number }) => a.id).sort()).toEqual([idAnak, idAnakLain].sort());
    expect(res.body[0]).toEqual(
      expect.objectContaining({ nis: expect.any(String), kelas: expect.any(String), waliKelas: expect.any(String), aktif: true }),
    );
  });

  it("murid lain → 403 di setiap endpoint; murid tidak ada → 404", async () => {
    const jalur = [
      `/api/orang-tua/anak/${idMuridBukanAnak}/dashboard`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/kehadiran`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/riwayat`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/riwayat/${SENIN}`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/riwayat/sesi`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/kehadiran/harian`,
      `/api/orang-tua/anak/${idMuridBukanAnak}/kehadiran/semester`,
      `/api/orang-tua/aktivitas?idMurid=${idMuridBukanAnak}`,
    ];
    for (const url of jalur) {
      expect((await request(app).get(url).set("Cookie", cookieOrtuDemo)).status, url).toBe(403);
    }
    expect((await request(app).get("/api/orang-tua/anak/99999999/dashboard").set("Cookie", cookieOrtuDemo)).status).toBe(404);
  });

  it("guru tidak boleh membuka portal orang tua; parameter tidak valid → 400", async () => {
    const budi = await prisma.akun.findUniqueOrThrow({ where: { username: "guru.budi" } });
    const cookieGuru = `token=${buatToken({ sub: budi.id, role: "GURU" }, false)}`;
    expect((await request(app).get("/api/orang-tua/anak").set("Cookie", cookieGuru)).status).toBe(403);
    const res = await request(app).get(`/api/orang-tua/anak/${idAnak}/riwayat?bulan=2026-13`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(400);
  });
});

describe("Fase 13 — status per jam & ringkasan", () => {
  it("kehadiran Senin: sesi pertama Hadir Terlambat, sisanya Hadir; log gerbang 07:20", async () => {
    const res = await request(app).get(`/api/orang-tua/anak/${idAnak}/kehadiran?tanggal=${SENIN}`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    const status = res.body.sesi.map((s: { status: string }) => s.status);
    expect(status[0]).toBe("HADIR_TERLAMBAT");
    expect(status.slice(1).every((s: string) => s === "HADIR")).toBe(true);
    expect(res.body).toMatchObject({ statusHarian: "HADIR_TERLAMBAT", hariSekolah: true, duaJalurSinkron: true, gerbang: { jamTiba: "07:20" } });
    expect(res.body.jumlahHadir).toBe(res.body.jumlahSesi);
  });

  it("riwayat bulan uji: KPI & urutan hari sesuai data", async () => {
    const res = await request(app).get(`/api/orang-tua/anak/${idAnak}/riwayat?bulan=${BULAN_UJI}`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    expect(res.body.ringkasan).toEqual({ hariEfektif: 3, hadir: 0, hadirTerlambat: 1, izin: 1, sakit: 0, alfa: 1, persenHadir: 33.3 });
    expect(res.body.hari.map((h: { tanggal: string; status: string }) => [h.tanggal, h.status])).toEqual([
      [RABU, "ALFA"],
      [SELASA, "IZIN"],
      [SENIN, "HADIR_TERLAMBAT"],
    ]);
    expect(res.body.hari[2].jamTiba).toBe("07:20");
  });

  it("rincian Rabu: dua jalur tidak sinkron (Alfa di satu jam padahal hadir di jam lain)", async () => {
    const res = await request(app).get(`/api/orang-tua/anak/${idAnak}/riwayat/${RABU}`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    expect(res.body.sesi[1].status).toBe("ALFA");
    expect(res.body.duaJalurSinkron).toBe(false);
  });

  it("dashboard (jam tiruan Senin 08:00): status hari ini & keterlambatan bulan ini", async () => {
    const hasil = await dashboard.ambil(idAkunOrtuDemo, idAnak, keWaktuJakarta(SENIN, "08:00"));
    expect(hasil.hariIni.statusHarian).toBe("HADIR_TERLAMBAT");
    expect(hasil.bulan).toBe(BULAN_UJI);
    expect(hasil.keterlambatan).toMatchObject({ jumlahBulanIni: 1, tindakLanjut: null, batasMasuk: "07:00" });
  });

  it("ringkasan bulan berjalan cocok dengan seed (hari efektif = tanggal yang punya presensi)", async () => {
    const res = await request(app).get(`/api/orang-tua/anak/${idAnakLain}/riwayat`).set("Cookie", cookieOrtuDemo);
    const { dari, sampai } = rentangBulan(tanggalHariIni().slice(0, 7));
    const tanggalTercatat = await prisma.absensiPelajaran.groupBy({
      by: ["tanggal"],
      where: { idMurid: idAnakLain, tanggal: { gte: keTanggalDb(dari), lte: keTanggalDb(sampai) } },
    });
    const r = res.body.ringkasan;
    expect(r.hariEfektif).toBe(tanggalTercatat.length);
    expect(r.hadir + r.hadirTerlambat + r.izin + r.sakit + r.alfa).toBe(r.hariEfektif);
  });

  it("aktivitas terbaru berisi presensi & notifikasi, terbaru dulu", async () => {
    const res = await request(app).get(`/api/orang-tua/aktivitas?idMurid=${idAnakLain}`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    const waktu = res.body.map((a: { waktu: string }) => a.waktu);
    expect(waktu).toEqual([...waktu].sort().reverse());
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe("Kehadiran per pekan/bulan/semester & riwayat per sesi", () => {
  it("pekan uji (jam tiruan Rabu 10:00): Senin–Jumat tampil, Kamis & Jumat belum berlangsung", async () => {
    const hasil = await kehadiran.harian(idAkunOrtuDemo, idAnak, "MINGGU", undefined, keWaktuJakarta(RABU, "10:00"));
    expect(hasil.dari).toBe(SENIN);
    expect(hasil.hari.map((h) => [h.tanggal, h.status])).toEqual([
      [SENIN, "HADIR_TERLAMBAT"],
      [SELASA, "IZIN"],
      [RABU, "ALFA"],
      ["2026-04-16", null],
      ["2026-04-17", null],
    ]);
    const kamis = hasil.hari[3]!;
    expect(kamis.berlangsung).toBe(false);
    expect(kamis.sesi.every((s) => s.status === null)).toBe(true);
    expect(hasil.hari[0]!.jamTiba).toBe("07:20");
    expect(hasil.hari[0]!.sesi[0]!.status).toBe("HADIR_TERLAMBAT");
    expect(hasil.kolomJam.length).toBeGreaterThan(0);
    expect(hasil.ringkasan).toMatchObject({ hariEfektif: 3, terlambat: 1, alfaSesi: 1, persenHadir: 33.3 });
  });

  it("bulan uji yang sudah lewat: hanya hari yang punya presensi", async () => {
    const hasil = await kehadiran.harian(idAkunOrtuDemo, idAnak, "BULAN", BULAN_UJI, keWaktuJakarta("2026-05-10", "09:00"));
    expect(hasil.hari.map((h) => h.tanggal)).toEqual([SENIN, SELASA, RABU]);
  });

  it("semester: jumlah per bulan sama dengan ringkasan total, bulan terbaru dulu", async () => {
    const res = await request(app).get(`/api/orang-tua/anak/${idAnakLain}/kehadiran/semester`).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    const bulan: { bulan: string; hariEfektif: number; alfaSesi: number }[] = res.body.bulan;
    expect(bulan.map((b) => b.bulan)).toEqual([...bulan.map((b) => b.bulan)].sort().reverse());
    expect(bulan.reduce((n, b) => n + b.hariEfektif, 0)).toBe(res.body.ringkasan.hariEfektif);
    expect(bulan.reduce((n, b) => n + b.alfaSesi, 0)).toBe(res.body.ringkasan.alfaSesi);
  });

  it("riwayat per sesi: gerbang sebelum sesi, izin seharian digabung, filter status", async () => {
    const url = `/api/orang-tua/anak/${idAnak}/riwayat/sesi?dari=${SENIN}&sampai=${RABU}&limit=100`;
    const res = await request(app).get(url).set("Cookie", cookieOrtuDemo);
    expect(res.status).toBe(200);
    const baris: { tanggal: string; jenis: string; mapel: string; status: string }[] = res.body.data;
    expect(baris[0]!.tanggal).toBe(RABU);
    const selasa = baris.filter((b) => b.tanggal === SELASA);
    expect(selasa).toEqual([expect.objectContaining({ mapel: "Semua pelajaran", status: "IZIN" })]);
    const senin = baris.filter((b) => b.tanggal === SENIN);
    expect(senin[0]).toMatchObject({ jenis: "GERBANG", status: "TERLAMBAT" });
    expect(senin[1]!.status).toBe("HADIR_TERLAMBAT");

    const alfa = await request(app).get(`${url}&status=ALFA`).set("Cookie", cookieOrtuDemo);
    expect(alfa.body.total).toBe(1);
    const terlambat = await request(app).get(`${url}&status=TERLAMBAT`).set("Cookie", cookieOrtuDemo);
    expect(terlambat.body.total).toBe(2);
  });

  it("riwayat per sesi: rentang terbalik atau terlalu panjang → 400", async () => {
    const dasar = `/api/orang-tua/anak/${idAnak}/riwayat/sesi`;
    expect((await request(app).get(`${dasar}?dari=${RABU}&sampai=${SENIN}`).set("Cookie", cookieOrtuDemo)).status).toBe(400);
    expect((await request(app).get(`${dasar}?dari=2026-01-01&sampai=2026-06-30`).set("Cookie", cookieOrtuDemo)).status).toBe(400);
  });
});
