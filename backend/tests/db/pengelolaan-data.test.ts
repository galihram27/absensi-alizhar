import ExcelJS from "exceljs";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { ambilDataSumber, jalankanSinkronisasi } from "../../src/modules/admin/sinkronisasi/sinkronisasi.service.js";
import type { DataSumber } from "../../src/modules/admin/sinkronisasi/sinkronisasi.schema.js";

const app = createApp();
let cookieAdmin: string;

beforeAll(async () => {
  const res = await request(app).post("/api/auth/login").send({ identifier: "admin", password: "Admin123!" });
  cookieAdmin = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;
});

afterAll(async () => {
  await prisma.$disconnect();
});

function get(url: string) {
  return request(app).get(url).set("Cookie", cookieAdmin);
}

async function kelas8B() {
  return prisma.kelas.findUniqueOrThrow({ where: { namaKelas: "8B" } });
}

describe("Fase 6 — data kelas & siswa", () => {
  it("GET /api/admin/kelas?tingkat=8 → rombel A–I dengan jumlah siswa sesuai DB", async () => {
    const res = await get("/api/admin/kelas?tingkat=8");
    expect(res.status).toBe(200);
    expect(res.body.map((k: { rombel: string }) => k.rombel)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
    const b = res.body.find((k: { namaKelas: string }) => k.namaKelas === "8B");
    const id = (await kelas8B()).id;
    expect(b.jumlahSiswaAktif).toBe(await prisma.murid.count({ where: { idKelas: id, aktif: true } }));
    expect(b.jumlahSiswa).toBe(await prisma.murid.count({ where: { idKelas: id } }));
    expect(b.waliKelas).toEqual(expect.any(String));
  });

  it("daftar murid: paginasi, cari nama/NIS, filter status", async () => {
    const id = (await kelas8B()).id;
    const semua = await get(`/api/admin/kelas/${id}/murid?limit=5`);
    expect(semua.status).toBe(200);
    expect(semua.body.data).toHaveLength(Math.min(5, semua.body.total));
    expect(semua.body.total).toBe(await prisma.murid.count({ where: { idKelas: id } }));

    const contoh = semua.body.data[0];
    const cariNis = await get(`/api/admin/kelas/${id}/murid?search=${contoh.nis}`);
    expect(cariNis.body.data.map((m: { nis: string }) => m.nis)).toEqual([contoh.nis]);

    const nonaktif = await get(`/api/admin/kelas/${id}/murid?status=nonaktif`);
    expect(nonaktif.body.total).toBe(await prisma.murid.count({ where: { idKelas: id, aktif: false } }));
  });

  it("kelas tidak ada → 404; parameter salah → 400", async () => {
    expect((await get("/api/admin/kelas/999999/murid")).status).toBe(404);
    expect((await get("/api/admin/kelas/abc/murid")).status).toBe(400);
    expect((await get("/api/admin/kelas?tingkat=10")).status).toBe(400);
  });

  it("detail murid: kelas, wali kelas, orang tua; tanpa NIK", async () => {
    const ortu = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" }, include: { anak: true } });
    const idMurid = ortu.anak[0]!.idMurid;
    const res = await get(`/api/admin/murid/${idMurid}`);
    expect(res.status).toBe(200);
    expect(res.body.orangTua.map((o: { id: number }) => o.id)).toContain(ortu.id);
    expect(JSON.stringify(res.body)).not.toContain(ortu.nik);
  });

  it("export Excel: file .xlsx berisi baris sesuai filter", async () => {
    const id = (await kelas8B()).id;
    const res = await get(`/api/admin/kelas/${id}/murid/export?status=aktif`)
      .buffer(true)
      .parse((r, cb) => {
        const potongan: Buffer[] = [];
        r.on("data", (c: Buffer) => potongan.push(c));
        r.on("end", () => cb(null, Buffer.concat(potongan)));
      });
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("spreadsheetml");
    expect(res.headers["content-disposition"]).toMatch(/Daftar-Siswa-8B-\d{4}-\d{2}-\d{2}\.xlsx/);

    const workbook = new ExcelJS.Workbook();
    const isiFile = res.body as Buffer;
    // exceljs meminta ArrayBuffer murni, jadi potong bagian Buffer yang dipakai saja.
    await workbook.xlsx.load(isiFile.buffer.slice(isiFile.byteOffset, isiFile.byteOffset + isiFile.byteLength) as ArrayBuffer);
    const sheet = workbook.worksheets[0]!;
    const barisData = sheet.rowCount - 3; // judul, baris kosong, header
    expect(barisData).toBe(await prisma.murid.count({ where: { idKelas: id, aktif: true } }));
    expect(sheet.getRow(3).getCell(2).value).toBe("NIS");
  });

  it("hanya ADMIN", async () => {
    const res = await request(app).post("/api/auth/login").send({ identifier: "guru.budi", password: "Guru123!" });
    const cookieGuru = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;
    expect((await request(app).get("/api/admin/kelas").set("Cookie", cookieGuru)).status).toBe(403);
  });
});

describe("Fase 6 — sinkronisasi", () => {
  it("POST /api/admin/sync atas data yang sama dengan seed → 0 ditambah, 0 dinonaktifkan; diulang tanpa duplikat", async () => {
    const jumlahAwal = await prisma.murid.count();
    for (let i = 0; i < 2; i++) {
      const res = await request(app).post("/api/admin/sync").set("Cookie", cookieAdmin);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: "SUKSES", ditambah: 0, dinonaktifkan: 0 });
    }
    expect(await prisma.murid.count()).toBe(jumlahAwal);

    const log = await get("/api/admin/sync/logs?limit=1");
    expect(log.body[0]).toMatchObject({ status: "SUKSES" });
  });

  it("murid yang hilang dari sumber dinonaktifkan, lalu aktif lagi saat muncul kembali", async () => {
    const asli = (await ambilDataSumber()) as DataSumber;
    const hilang = asli.murid[0]!;
    const tanpaSatuMurid = { ...asli, murid: asli.murid.slice(1) };

    const hasil1 = await jalankanSinkronisasi(null, tanpaSatuMurid);
    expect(hasil1).toMatchObject({ ditambah: 0, dinonaktifkan: 1 });
    expect((await prisma.murid.findUniqueOrThrow({ where: { nis: hilang.nis } })).aktif).toBe(false);

    const hasil2 = await jalankanSinkronisasi(null, asli);
    expect(hasil2).toMatchObject({ ditambah: 0, diperbarui: 1, dinonaktifkan: 0 });
    expect((await prisma.murid.findUniqueOrThrow({ where: { nis: hilang.nis } })).aktif).toBe(true);
  });

  it("data tidak valid → 422, log GAGAL, data tidak berubah", async () => {
    const asli = (await ambilDataSumber()) as DataSumber;
    const rusak = { ...asli, murid: [{ ...asli.murid[0]!, nama: "" }, ...asli.murid.slice(1)] };
    const jumlahAktif = await prisma.murid.count({ where: { aktif: true } });

    await expect(jalankanSinkronisasi(null, rusak)).rejects.toMatchObject({ status: 422 });
    const log = await prisma.logSinkronisasi.findFirstOrThrow({ orderBy: { waktuMulai: "desc" } });
    expect(log.status).toBe("GAGAL");
    expect(log.pesan).toMatch(/Data sumber tidak valid/);
    expect(await prisma.murid.count({ where: { aktif: true } })).toBe(jumlahAktif);
  });

  it("gagal di tengah transaksi → semua perubahan dibatalkan (rollback)", async () => {
    const asli = (await ambilDataSumber()) as DataSumber;
    const namaMapelAsli = asli.mapel[0]!.nama;
    // Mapel diubah lebih dulu, lalu dua guru diberi NIP sama → melanggar UNIQUE saat menyimpan guru.
    const gagalDiTengah: DataSumber = {
      ...asli,
      mapel: [{ ...asli.mapel[0]!, nama: "Mapel Uji Rollback" }, ...asli.mapel.slice(1)],
      guru: [asli.guru[0]!, { ...asli.guru[1]!, nip: asli.guru[0]!.nip }, ...asli.guru.slice(2)],
    };

    await expect(jalankanSinkronisasi(null, gagalDiTengah)).rejects.toMatchObject({ status: 500 });
    const mapel = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kodeSumber: asli.mapel[0]!.kode } });
    expect(mapel.namaMapel).toBe(namaMapelAsli);
    const log = await prisma.logSinkronisasi.findFirstOrThrow({ orderBy: { waktuMulai: "desc" } });
    expect(log.status).toBe("GAGAL");
  });

  afterAll(async () => {
    // Pastikan log terakhir SUKSES agar dashboard tidak menampilkan banner gagal setelah test.
    await jalankanSinkronisasi(null);
  });
});
