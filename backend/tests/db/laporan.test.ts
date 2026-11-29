import ExcelJS from "exceljs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keJamDb, keTanggalDb, keWaktuJakarta } from "../../src/lib/waktu.js";

const app = createApp();
// Tanggal lampau khusus test (Senin) di luar rentang data seed (3 minggu terakhir); dibersihkan di afterAll.
const TANGGAL_UJI = "2026-03-02";
let cookieAdmin: string;
let idKelas7A: number;

function bacaBiner(req: request.Test) {
  return req.buffer(true).parse((res, cb) => {
    const potongan: Buffer[] = [];
    res.on("data", (c: Buffer) => potongan.push(c));
    res.on("end", () => cb(null, Buffer.concat(potongan)));
  });
}

async function bacaExcel(isi: Buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength) as ArrayBuffer);
  return workbook.worksheets[0]!;
}

async function hapusDataUji() {
  await prisma.absensiPelajaran.deleteMany({ where: { tanggal: keTanggalDb(TANGGAL_UJI) } });
  await prisma.absensiHarian.deleteMany({ where: { tanggal: keTanggalDb(TANGGAL_UJI) } });
}

beforeAll(async () => {
  const res = await request(app).post("/api/auth/login").send({ identifier: "admin", password: "Admin123!" });
  cookieAdmin = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;

  await hapusDataUji();
  const kelas = await prisma.kelas.findUniqueOrThrow({ where: { namaKelas: "7A" } });
  idKelas7A = kelas.id;
  const [sesi1, sesi2] = await prisma.jadwal.findMany({ where: { idKelas: kelas.id, hari: "SENIN" }, orderBy: { jamMulai: "asc" }, take: 2 });
  const [a, b, c] = await prisma.murid.findMany({ where: { idKelas: kelas.id, aktif: true }, orderBy: { id: "asc" }, take: 3 });

  // Data kecil yang hasilnya dihitung manual:
  //   A: HADIR, HADIR (+ terlambat di gerbang) → HADIR
  //   B: HADIR, IZIN                           → IZIN
  //   C: SAKIT, ALFA                           → ALFA (Alfa didahulukan)
  const catat = (idMurid: number, idJadwal: number, status: "HADIR" | "IZIN" | "SAKIT" | "ALFA", idGuru: number) => ({
    idMurid,
    idJadwal,
    tanggal: keTanggalDb(TANGGAL_UJI),
    status,
    idGuruPencatat: idGuru,
  });
  await prisma.absensiPelajaran.createMany({
    data: [
      catat(a!.id, sesi1!.id, "HADIR", sesi1!.idGuru),
      catat(a!.id, sesi2!.id, "HADIR", sesi2!.idGuru),
      catat(b!.id, sesi1!.id, "HADIR", sesi1!.idGuru),
      catat(b!.id, sesi2!.id, "IZIN", sesi2!.idGuru),
      catat(c!.id, sesi1!.id, "SAKIT", sesi1!.idGuru),
      catat(c!.id, sesi2!.id, "ALFA", sesi2!.idGuru),
    ],
  });
  const piket = await prisma.jadwalPiket.findFirstOrThrow({ where: { hari: "SENIN" } });
  await prisma.absensiHarian.create({
    data: {
      idMurid: a!.id,
      idGuruPiket: piket.idGuru,
      tanggal: keTanggalDb(TANGGAL_UJI),
      jamDatang: keJamDb("07:12"),
      pembinaanMulai: keWaktuJakarta(TANGGAL_UJI, "07:12"),
    },
  });
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

function laporan(jenis: string, query: Record<string, string | number>) {
  return request(app).get(`/api/admin/laporan/${jenis}`).query(query).set("Cookie", cookieAdmin);
}

describe("Fase 9 — rekap kehadiran per rombel", () => {
  it("data kecil: angka sesuai hitungan manual", async () => {
    const res = await laporan("kehadiran", { dari: TANGGAL_UJI, sampai: TANGGAL_UJI, idKelas: idKelas7A });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0]).toMatchObject({
      namaKelas: "7A",
      hadir: 1,
      izin: 1,
      sakit: 0,
      alfa: 1,
      tercatat: 3,
      persenHadir: 33.3,
      terlambat: 1,
      terlambatTinggi: false,
    });
  });

  it("filter tingkat & tanpa filter: jumlah rombel benar; paginasi", async () => {
    const tingkat8 = await laporan("kehadiran", { dari: "2026-11-01", sampai: "2026-11-30", tingkat: 8, limit: 100 });
    expect(tingkat8.body.data.map((r: { tingkat: number }) => r.tingkat)).toEqual(Array(9).fill(8));

    const semua = await laporan("kehadiran", { dari: "2026-11-01", sampai: "2026-11-30", limit: 10, page: 3 });
    expect(semua.body.total).toBe(27);
    expect(semua.body.data).toHaveLength(7);
  });

  it("jumlah siswa = murid aktif saat ini", async () => {
    const res = await laporan("kehadiran", { dari: TANGGAL_UJI, sampai: TANGGAL_UJI, idKelas: idKelas7A });
    expect(res.body.data[0].jumlahSiswa).toBe(await prisma.murid.count({ where: { idKelas: idKelas7A, aktif: true } }));
  });

  it("validasi: tanggal mulai setelah tanggal selesai → 400; format salah → 400; guru → 403", async () => {
    expect((await laporan("kehadiran", { dari: "2026-11-30", sampai: "2026-11-01" })).status).toBe(400);
    expect((await laporan("kehadiran", { dari: "30-11-2026", sampai: "2026-11-30" })).status).toBe(400);

    // Token guru dibuat langsung agar test tidak bergantung pada password akun demo (bisa diubah saat uji manual).
    const akunGuru = await prisma.akun.findFirstOrThrow({ where: { role: "GURU", status: "AKTIF" } });
    const cookieGuru = `token=${buatToken({ sub: akunGuru.id, role: "GURU" }, false)}`;
    const guru = await request(app).get("/api/admin/laporan/kehadiran").query({ dari: "2026-11-01", sampai: "2026-11-30" }).set("Cookie", cookieGuru);
    expect(guru.status).toBe(403);
  });
});

describe("Fase 9 — ekspor", () => {
  it("export Excel rekap kehadiran berisi baris sama dengan filter aktif", async () => {
    const res = await bacaBiner(
      request(app).get("/api/admin/laporan/kehadiran/export").query({ dari: "2026-11-01", sampai: "2026-11-30", tingkat: 9, format: "xlsx" }).set("Cookie", cookieAdmin),
    );
    expect(res.status).toBe(200);
    expect(res.headers["content-disposition"]).toMatch(/Laporan-Kehadiran-2026-11-01_2026-11-30\.xlsx/);
    const sheet = await bacaExcel(res.body as Buffer);
    expect(sheet.rowCount - 4).toBe(9); // judul, keterangan, baris kosong, header
    expect(String(sheet.getRow(2).getCell(1).value)).toContain("Seluruh Kelas 9");
  });

  it("export PDF menghasilkan file PDF", async () => {
    const res = await bacaBiner(
      request(app).get("/api/admin/laporan/kehadiran/export").query({ dari: "2026-11-01", sampai: "2026-11-30", format: "pdf" }).set("Cookie", cookieAdmin),
    );
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("application/pdf");
    expect((res.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
  });

  it("unduh rincian per rombel: hanya murid rombel itu; kelas tak dikenal → 404", async () => {
    const res = await bacaBiner(
      request(app).get(`/api/admin/laporan/kehadiran/${idKelas7A}/rincian`).query({ dari: TANGGAL_UJI, sampai: TANGGAL_UJI, format: "xlsx" }).set("Cookie", cookieAdmin),
    );
    expect(res.status).toBe(200);
    const sheet = await bacaExcel(res.body as Buffer);
    const jumlahBaris = sheet.rowCount - 4;
    expect(jumlahBaris).toBe(await prisma.murid.count({ where: { idKelas: idKelas7A, aktif: true } }));

    const tidakAda = await request(app).get("/api/admin/laporan/kehadiran/999999/rincian").query({ dari: TANGGAL_UJI, sampai: TANGGAL_UJI, format: "xlsx" }).set("Cookie", cookieAdmin);
    expect(tidakAda.status).toBe(404);
  });
});

describe("Fase 9 — laporan lain", () => {
  it("keterlambatan: total sesuai DB, status pembinaan terisi", async () => {
    const res = await laporan("keterlambatan", { dari: "2026-11-01", sampai: "2026-11-30", limit: 5 });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(
      await prisma.absensiHarian.count({ where: { tanggal: { gte: keTanggalDb("2026-11-01"), lte: keTanggalDb("2026-11-30") } } }),
    );
    expect(res.body.data[0]).toEqual(expect.objectContaining({ jamDatang: expect.stringMatching(/^\d{2}:\d{2}$/), labelPembinaan: expect.any(String) }));
  });

  it("keterlambatan data uji: siswa A 7A tercatat jam 07:12", async () => {
    const res = await laporan("keterlambatan", { dari: TANGGAL_UJI, sampai: TANGGAL_UJI, idKelas: idKelas7A });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ kelas: "7A", jamDatang: "07:12", statusPembinaan: "SELESAI_OTOMATIS" });
  });

  it("aktivitas sistem: pencarian deskripsi", async () => {
    const res = await laporan("aktivitas", { dari: "2026-01-01", sampai: "2026-12-31", search: "Sinkronisasi", limit: 100 });
    expect(res.status).toBe(200);
    expect(res.body.data.every((a: { deskripsi: string }) => /sinkronisasi/i.test(a.deskripsi))).toBe(true);
  });

  it("pengajuan izin: pengajuan yang periodenya beririsan dengan rentang", async () => {
    const res = await laporan("izin", { dari: "2026-01-01", sampai: "2026-12-31", limit: 100 });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(await prisma.pengajuanIzin.count());
  });
});
