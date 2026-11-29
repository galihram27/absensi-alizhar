import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

const app = createApp();
const NIK_UJI = "3171999900000001"; // khusus test, dibersihkan di afterAll
let cookieAdmin: string;
let muridA: { id: number; kelas: string };
let muridB: { id: number; kelas: string };

async function login(identifier: string, password: string) {
  return request(app).post("/api/auth/login").send({ identifier, password });
}

function sebagaiAdmin(req: request.Test) {
  return req.set("Cookie", cookieAdmin);
}

async function hapusDataUji() {
  const ortu = await prisma.orangTua.findUnique({ where: { nik: NIK_UJI } });
  if (!ortu) return;
  await prisma.orangTua.delete({ where: { id: ortu.id } });
  if (ortu.idAkun) await prisma.akun.delete({ where: { id: ortu.idAkun } });
}

beforeAll(async () => {
  await hapusDataUji();
  const res = await login("admin", "Admin123!");
  cookieAdmin = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;

  // Dua murid aktif dari kelas berbeda.
  const m7 = await prisma.murid.findFirstOrThrow({ where: { aktif: true, kelas: { namaKelas: "7C" } }, include: { kelas: true } });
  const m9 = await prisma.murid.findFirstOrThrow({ where: { aktif: true, kelas: { namaKelas: "9D" } }, include: { kelas: true } });
  muridA = { id: m7.id, kelas: m7.kelas.namaKelas };
  muridB = { id: m9.id, kelas: m9.kelas.namaKelas };
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

describe("Fase 7 — daftar orang tua", () => {
  it("ringkasan sesuai DB, NIK disamarkan", async () => {
    const res = await sebagaiAdmin(request(app).get("/api/admin/orang-tua"));
    expect(res.status).toBe(200);
    const total = await prisma.orangTua.count();
    expect(res.body.ringkasan.total).toBe(total);
    expect(res.body.ringkasan.punyaWhatsapp).toBe(await prisma.orangTua.count({ where: { noHp: { not: null } } }));
    expect(res.body.data.every((o: { nik: string }) => /^\d{4}\*{8}\d{4}$/.test(o.nik))).toBe(true);
  });

  it("cari berdasarkan NIS anak & nama anak menemukan orang tuanya", async () => {
    const demo = await prisma.orangTua.findUniqueOrThrow({
      where: { nik: "3171000000000001" },
      include: { anak: { include: { murid: true } } },
    });
    const anak = demo.anak[0]!.murid;
    for (const kata of [anak.nis, anak.nama]) {
      const res = await sebagaiAdmin(request(app).get("/api/admin/orang-tua").query({ search: kata }));
      expect(res.body.data.map((o: { id: number }) => o.id)).toContain(demo.id);
    }
  });

  it("filter kelas hanya menampilkan orang tua yang punya anak di kelas itu", async () => {
    const kelas = await prisma.kelas.findUniqueOrThrow({ where: { namaKelas: "8B" } });
    const res = await sebagaiAdmin(request(app).get("/api/admin/orang-tua").query({ idKelas: kelas.id }));
    for (const ortu of res.body.data as { anak: { kelas: string }[] }[]) {
      expect(ortu.anak.some((a) => a.kelas === "8B")).toBe(true);
    }
  });
});

describe("Fase 7 — tambah, ubah, pemetaan, hapus", () => {
  let idOrtu: number;
  let passwordSementara: string;

  it("NIK tidak 16 digit → 400; buat akun tanpa anak → 422", async () => {
    const nikSalah = await sebagaiAdmin(request(app).post("/api/admin/orang-tua")).send({ nik: "123", nama: "Uji" });
    expect(nikSalah.status).toBe(400);
    expect(nikSalah.body.message).toBe("NIK harus 16 digit angka.");

    const tanpaAnak = await sebagaiAdmin(request(app).post("/api/admin/orang-tua")).send({ nik: NIK_UJI, nama: "Uji", buatAkun: true });
    expect(tanpaAnak.status).toBe(422);
  });

  it("tambah orang tua dengan 2 anak di kelas berbeda + akun login → password sementara dikembalikan sekali", async () => {
    const res = await sebagaiAdmin(request(app).post("/api/admin/orang-tua")).send({
      nik: NIK_UJI,
      nama: "Orang Tua Uji",
      email: "",
      noHp: "0812-3456-7890",
      anak: [
        { idMurid: muridA.id, hubungan: "AYAH" },
        { idMurid: muridB.id, hubungan: "AYAH" },
      ],
      buatAkun: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.passwordSementara).toMatch(/^.{12}$/);
    idOrtu = res.body.id;
    passwordSementara = res.body.passwordSementara;

    const detail = await sebagaiAdmin(request(app).get(`/api/admin/orang-tua/${idOrtu}`));
    expect(detail.body.anak.map((a: { kelas: string }) => a.kelas).sort()).toEqual([muridA.kelas, muridB.kelas].sort());
    expect(detail.body.noHp).toBe("081234567890"); // spasi & strip dibersihkan
    expect(detail.body.email).toBeNull(); // string kosong = tidak diisi
    expect(detail.body.nik).toBe("3171********0001");
  });

  it("orang tua baru bisa login dengan NIK + password sementara dan wajib ganti password", async () => {
    const res = await login(NIK_UJI, passwordSementara);
    expect(res.status).toBe(200);
    expect(res.body.harusGantiPassword).toBe(true);
    expect(res.body.anak).toHaveLength(2);
  });

  it("NIK yang sama tidak bisa dipakai lagi → 409", async () => {
    const res = await sebagaiAdmin(request(app).post("/api/admin/orang-tua")).send({ nik: NIK_UJI, nama: "Ganda" });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("NIK sudah terdaftar untuk orang tua lain.");
  });

  it("menghubungkan murid yang sama dua kali → 409 'Murid sudah terhubung'", async () => {
    const res = await sebagaiAdmin(request(app).post(`/api/admin/orang-tua/${idOrtu}/murid`)).send({
      idMurid: muridA.id,
      hubungan: "AYAH",
    });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/Murid sudah terhubung/);
  });

  it("lepas murid: boleh selama masih ada anak lain; anak terakhir dengan akun aktif → 422", async () => {
    const lepasPertama = await sebagaiAdmin(request(app).delete(`/api/admin/orang-tua/${idOrtu}/murid/${muridB.id}`));
    expect(lepasPertama.status).toBe(200);
    expect(lepasPertama.body.anak).toHaveLength(1);

    const lepasTerakhir = await sebagaiAdmin(request(app).delete(`/api/admin/orang-tua/${idOrtu}/murid/${muridA.id}`));
    expect(lepasTerakhir.status).toBe(422);
  });

  it("ubah nama & no. HP", async () => {
    const res = await sebagaiAdmin(request(app).patch(`/api/admin/orang-tua/${idOrtu}`)).send({ nama: "Orang Tua Uji Diubah", noHp: "" });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nama: "Orang Tua Uji Diubah", noHp: null });
  });

  it("log aktivitas tidak pernah memuat NIK", async () => {
    const log = await prisma.logAktivitas.findMany({ where: { entitas: "orang_tua", idEntitas: idOrtu } });
    expect(log.length).toBeGreaterThan(0);
    expect(log.every((l) => !l.deskripsi.includes(NIK_UJI))).toBe(true);
  });

  it("hapus orang tua → relasi & akun ikut terhapus", async () => {
    const sebelum = await prisma.orangTua.findUniqueOrThrow({ where: { id: idOrtu } });
    const res = await sebagaiAdmin(request(app).delete(`/api/admin/orang-tua/${idOrtu}`));
    expect(res.status).toBe(200);
    expect(await prisma.orangTua.findUnique({ where: { id: idOrtu } })).toBeNull();
    expect(await prisma.orangTuaMurid.count({ where: { idOrangTua: idOrtu } })).toBe(0);
    expect(await prisma.akun.findUnique({ where: { id: sebelum.idAkun! } })).toBeNull();
    expect((await login(NIK_UJI, passwordSementara)).status).toBe(401);
  });
});

describe("Fase 7 — autocomplete murid", () => {
  it("GET /api/admin/murid/search?q= → maks 10 murid aktif; q terlalu pendek → 400", async () => {
    const murid = await prisma.murid.findFirstOrThrow({ where: { aktif: true } });
    const res = await sebagaiAdmin(request(app).get("/api/admin/murid/search").query({ q: murid.nama.slice(0, 4) }));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(10);
    expect(res.body[0]).toEqual(expect.objectContaining({ id: expect.any(Number), nis: expect.any(String), kelas: expect.any(String) }));

    expect((await sebagaiAdmin(request(app).get("/api/admin/murid/search").query({ q: "a" }))).status).toBe(400);
  });
});
