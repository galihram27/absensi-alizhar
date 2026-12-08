import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keJamDb, keTanggalDb, keWaktuJakarta } from "../../src/lib/waktu.js";
import { antreanHariIni } from "../../src/modules/guru-piket/guru-piket.bersama.js";
import * as catat from "../../src/modules/guru-piket/catat/catat.service.js";
import * as riwayat from "../../src/modules/guru-piket/riwayat/riwayat.service.js";

const app = createApp();
// Maret 2026 berada di luar rentang data seed; semua catatan bulan itu dibersihkan di afterAll.
const SENIN_UJI = "2026-03-23"; // guru.budi piket Senin, Rabu, Jumat
const SELASA_UJI = "2026-03-24";
const BULAN_UJI = "2026-03";

const pukul = (jam: string, tanggal = SENIN_UJI) => keWaktuJakarta(tanggal, jam);

let idAkunBudi: number;
let idGuruBudi: number;
let idAnakDemo: number;
let idAkunOrtuDemo: number;
let idMuridLain: number;

async function hapusDataUji() {
  const rentang = { gte: keTanggalDb(`${BULAN_UJI}-01`), lte: keTanggalDb(`${BULAN_UJI}-31`) };
  const catatan = await prisma.absensiHarian.findMany({ where: { tanggal: rentang }, select: { id: true } });
  await prisma.logAktivitas.deleteMany({ where: { entitas: "absensi_harian", idEntitas: { in: catatan.map((c) => c.id) } } });
  await prisma.absensiHarian.deleteMany({ where: { tanggal: rentang } });
  await prisma.notifikasi.deleteMany({ where: { jenis: "TERLAMBAT", waktu: { gte: pukul("00:00", `${BULAN_UJI}-01`), lt: pukul("00:00", "2026-04-01") } } });
}

/** Catatan keterlambatan langsung ke DB (untuk menyiapkan akumulasi di tanggal lain bulan uji). */
async function catatLangsung(idMurid: number, tanggal: string) {
  await prisma.absensiHarian.create({
    data: { idMurid, idGuruPiket: idGuruBudi, tanggal: keTanggalDb(tanggal), jamDatang: keJamDb("07:10"), pembinaanMulai: pukul("07:10", tanggal) },
  });
}

beforeAll(async () => {
  await hapusDataUji();
  const budi = await prisma.guru.findFirstOrThrow({ where: { akun: { username: "guru.budi" } } });
  idAkunBudi = budi.idAkun!;
  idGuruBudi = budi.id;

  const ortuDemo = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" }, include: { anak: true } });
  idAnakDemo = ortuDemo.anak[0]!.idMurid;
  idAkunOrtuDemo = ortuDemo.idAkun!;

  const lain = await prisma.murid.findFirstOrThrow({ where: { aktif: true, id: { notIn: ortuDemo.anak.map((a) => a.idMurid) } }, orderBy: { id: "desc" } });
  idMuridLain = lain.id;
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

describe("Fase 12 — akses portal piket", () => {
  it("guru tanpa jadwal piket → 403; guru piket → 200; /api/waktu memberi jam server", async () => {
    // Di seed semua guru berakun aktif punya jadwal piket, jadi jadwal satu guru dilepas sementara.
    const guruLain = await prisma.guru.findFirstOrThrow({ where: { id: { not: idGuruBudi }, akun: { status: "AKTIF" }, jadwalPiket: { some: {} } } });
    const jadwalAsli = await prisma.jadwalPiket.findMany({ where: { idGuru: guruLain.id } });
    await prisma.jadwalPiket.deleteMany({ where: { idGuru: guruLain.id } });
    try {
      const cookieBukanPiket = `token=${buatToken({ sub: guruLain.idAkun!, role: "GURU" }, false)}`;
      expect((await request(app).get("/api/piket/dashboard").set("Cookie", cookieBukanPiket)).status).toBe(403);
    } finally {
      await prisma.jadwalPiket.createMany({ data: jadwalAsli.map((j) => ({ idGuru: j.idGuru, hari: j.hari })) });
    }

    const cookieBudi = `token=${buatToken({ sub: idAkunBudi, role: "GURU" }, false)}`;
    expect((await request(app).get("/api/piket/dashboard").set("Cookie", cookieBudi)).status).toBe(200);
    const waktu = await request(app).get("/api/waktu").set("Cookie", cookieBudi);
    expect(Math.abs(Date.parse(waktu.body.sekarang) - Date.now())).toBeLessThan(5_000);
  });

  it("bukan hari piket → 403; sebelum batas masuk → 403 dengan pesan jelas", async () => {
    await expect(catat.catat(idAkunBudi, { idMurid: idAnakDemo }, pukul("08:00", SELASA_UJI))).rejects.toMatchObject({ status: 403 });
    await expect(catat.catat(idAkunBudi, { idMurid: idAnakDemo }, pukul("06:55"))).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("07:00"),
    });
    const antrean = await antreanHariIni(idAkunBudi, pukul("08:00", SELASA_UJI));
    expect(antrean.pencatatan.boleh).toBe(false);
  });
});

describe("Fase 12 — catat keterlambatan & pembinaan", () => {
  it("catat → muncul di antrean (sedang pembinaan) + notifikasi orang tua demo + log", async () => {
    const hasil = await catat.catat(idAkunBudi, { idMurid: idAnakDemo, catatan: "Ban sepeda bocor." }, pukul("07:20"));
    expect(hasil).toMatchObject({ jamDatang: "07:20", statusPembinaan: "SEDANG", akumulasiBulanIni: 1, tindakLanjut: null });

    const antrean = await antreanHariIni(idAkunBudi, pukul("07:25"));
    expect(antrean.daftar.map((d) => d.idMurid)).toContain(idAnakDemo);
    expect(antrean.ringkasan).toMatchObject({ berjalan: 1 });

    const notif = await prisma.notifikasi.count({ where: { idAkun: idAkunOrtuDemo, idMurid: idAnakDemo, jenis: "TERLAMBAT", waktu: { gte: pukul("00:00") } } });
    expect(notif).toBe(1);
    expect(await prisma.logAktivitas.count({ where: { jenis: "CATAT_KETERLAMBATAN", idEntitas: hasil.id } })).toBe(1);
  });

  it("duplikat di hari yang sama → 409 dengan pesan jelas", async () => {
    await expect(catat.catat(idAkunBudi, { idMurid: idAnakDemo }, pukul("07:30"))).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("sudah tercatat terlambat hari ini"),
    });
  });

  it("tombol Selesai mengubah status; menyelesaikan lagi → 409", async () => {
    const antrean = await antreanHariIni(idAkunBudi, pukul("07:30"));
    const item = antrean.daftar.find((d) => d.idMurid === idAnakDemo)!;
    const selesai = await catat.selesaikan(idAkunBudi, item.id, pukul("07:30"));
    expect(selesai.statusPembinaan).toBe("SELESAI_MANUAL");
    await expect(catat.selesaikan(idAkunBudi, item.id, pukul("07:31"))).rejects.toMatchObject({ status: 409 });
  });

  it("setelah 20 menit status otomatis selesai (waktu tiruan)", async () => {
    const hasil = await catat.catat(idAkunBudi, { idMurid: idMuridLain }, pukul("07:21"));
    const statusPukul = async (jam: string) =>
      (await antreanHariIni(idAkunBudi, pukul(jam))).daftar.find((d) => d.id === hasil.id)!.statusPembinaan;
    expect(await statusPukul("07:40")).toBe("SEDANG");
    expect(await statusPukul("07:41")).toBe("SELESAI_OTOMATIS");
  });

  it("murid nonaktif ditolak", async () => {
    const murid = await prisma.murid.findFirstOrThrow({ where: { aktif: true, id: { notIn: [idAnakDemo, idMuridLain] } } });
    await prisma.murid.update({ where: { id: murid.id }, data: { aktif: false } });
    try {
      await expect(catat.catat(idAkunBudi, { idMurid: murid.id }, pukul("07:35"))).rejects.toMatchObject({ status: 400 });
    } finally {
      await prisma.murid.update({ where: { id: murid.id }, data: { aktif: true } });
    }
  });
});

describe("Fase 12 — akumulasi & tindak lanjut", () => {
  it("akumulasi bulan ini & tindak lanjut sesuai ambang (3× BK, 4× orang tua)", async () => {
    // Murid lain sudah 1× (07:21 di atas). Tambah 2 catatan → 3×.
    await catatLangsung(idMuridLain, "2026-03-04");
    await catatLangsung(idMuridLain, "2026-03-05");

    const [hasilCari] = (await catat.cariMurid((await prisma.murid.findUniqueOrThrow({ where: { id: idMuridLain } })).nis, pukul("08:00"))).filter(
      (m) => m.idMurid === idMuridLain,
    );
    expect(hasilCari).toMatchObject({ akumulasiBulanIni: 3, tindakLanjutJikaDicatat: "ARAHAN_BK", tercatatHariIniPukul: "07:21" });

    let daftar = await riwayat.daftar({ bulan: BULAN_UJI, status: "ARAHAN_BK", search: "" }, 1, 50, pukul("08:00"));
    expect(daftar.data.every((d) => d.idMurid === idMuridLain && d.tindakLanjut === "ARAHAN_BK")).toBe(true);
    expect(daftar.data).toHaveLength(3);

    await catatLangsung(idMuridLain, "2026-03-06");
    daftar = await riwayat.daftar({ bulan: BULAN_UJI, status: "PANGGILAN_ORTU", search: "" }, 1, 50, pukul("08:00"));
    expect(daftar.data).toHaveLength(4);
    expect(daftar.data[0]).toMatchObject({ akumulasiBulanIni: 4, tindakLanjut: "PANGGILAN_ORTU" });
  });

  it("riwayat bulan: KPI & total sesuai DB; ekspor PDF", async () => {
    const hasil = await riwayat.daftar({ bulan: BULAN_UJI, search: "" }, 1, 10, pukul("08:00"));
    const totalDb = await prisma.absensiHarian.count({ where: { tanggal: { gte: keTanggalDb(`${BULAN_UJI}-01`), lte: keTanggalDb(`${BULAN_UJI}-31`) } } });
    expect(hasil.total).toBe(totalDb);
    expect(hasil.ringkasan).toMatchObject({ totalCatatan: totalDb, jumlahSiswa: 2, sedangPembinaan: 0, perluTindakLanjut: 1 });

    const cookieBudi = `token=${buatToken({ sub: idAkunBudi, role: "GURU" }, false)}`;
    const pdf = await request(app).get("/api/piket/riwayat/export").query({ bulan: BULAN_UJI, format: "pdf" }).set("Cookie", cookieBudi);
    expect(pdf.status).toBe(200);
    expect(pdf.headers["content-type"]).toBe("application/pdf");
  });
});
