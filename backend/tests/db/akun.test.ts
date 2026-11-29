import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

const app = createApp();
const USERNAME_GURU = "uji.guru.fase8";
const USERNAME_ADMIN = "uji.admin.fase8";
let cookieAdmin: string;
let idAdminSendiri: number;
let idOrangTuaUji: number | null = null; // orang tua seed yang dibuatkan akun di test ini

function cookieDari(res: request.Response) {
  return (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!.split(";")[0]!;
}

function login(identifier: string, password: string) {
  return request(app).post("/api/auth/login").send({ identifier, password });
}

function admin(req: request.Test) {
  return req.set("Cookie", cookieAdmin);
}

async function bersihkanDataUji() {
  await prisma.akun.deleteMany({ where: { username: { startsWith: "uji." } } });
  if (idOrangTuaUji !== null) {
    const ortu = await prisma.orangTua.findUnique({ where: { id: idOrangTuaUji } });
    if (ortu?.idAkun) await prisma.akun.delete({ where: { id: ortu.idAkun } });
  }
}

beforeAll(async () => {
  await prisma.akun.deleteMany({ where: { username: { startsWith: "uji." } } });
  const res = await login("admin", "Admin123!");
  cookieAdmin = cookieDari(res);
  idAdminSendiri = res.body.id;
});

afterAll(async () => {
  await bersihkanDataUji();
  await prisma.$disconnect();
});

describe("Fase 8 — daftar akun", () => {
  it("ringkasan per role sesuai DB dan tidak terpengaruh filter", async () => {
    const res = await admin(request(app).get("/api/admin/akun").query({ role: "GURU" }));
    expect(res.status).toBe(200);
    expect(res.body.ringkasan).toEqual({
      total: await prisma.akun.count(),
      guru: await prisma.akun.count({ where: { role: "GURU" } }),
      orangTua: await prisma.akun.count({ where: { role: "ORANG_TUA" } }),
      admin: await prisma.akun.count({ where: { role: "ADMIN" } }),
    });
    expect(res.body.data.every((a: { role: string }) => a.role === "GURU")).toBe(true);
  });

  it("filter role + status + search bekerja bersamaan; paginasi benar", async () => {
    const res = await admin(request(app).get("/api/admin/akun").query({ role: "GURU", status: "NONAKTIF", search: "guru.non" }));
    expect(res.body.data.map((a: { username: string }) => a.username)).toEqual(["guru.nonaktif"]);

    const hal1 = await admin(request(app).get("/api/admin/akun").query({ limit: 5, page: 1 }));
    const hal2 = await admin(request(app).get("/api/admin/akun").query({ limit: 5, page: 2 }));
    expect(hal1.body.total).toBe(await prisma.akun.count());
    expect(hal1.body.data).toHaveLength(5);
    const idHal1 = hal1.body.data.map((a: { id: number }) => a.id);
    expect(hal2.body.data.every((a: { id: number }) => !idHal1.includes(a.id))).toBe(true);
  });

  it("orang tua tampil dengan NIK tersamar & keterangan Wali Murid; tidak ada NIK utuh", async () => {
    const res = await admin(request(app).get("/api/admin/akun").query({ role: "ORANG_TUA", limit: 100 }));
    const teks = JSON.stringify(res.body);
    expect(teks).not.toContain("3171000000000001");
    const demo = res.body.data.find((a: { nikTersamar: string }) => a.nikTersamar === "3171********0001");
    expect(demo.keterangan[0]).toMatch(/^Wali Murid /);
  });
});

describe("Fase 8 — tambah akun", () => {
  let idGuru: number;
  let idAkunGuru: number;
  let passwordGuru: string;

  it("kandidat guru = guru aktif yang belum punya akun", async () => {
    const res = await admin(request(app).get("/api/admin/akun/kandidat").query({ role: "GURU" }));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    idGuru = res.body[0].id;
    expect((await prisma.guru.findUniqueOrThrow({ where: { id: idGuru } })).idAkun).toBeNull();
  });

  it("username 16 digit → 400; username sudah dipakai (tidak peka huruf besar) → 409", async () => {
    const nik = await admin(request(app).post("/api/admin/akun")).send({ role: "GURU", idGuru, username: "1234567890123456" });
    expect(nik.status).toBe(400);
    const ganda = await admin(request(app).post("/api/admin/akun")).send({ role: "GURU", idGuru, username: "GURU.BUDI" });
    expect(ganda.status).toBe(409);
  });

  it("buat akun guru → password sementara; login wajib ganti password", async () => {
    const res = await admin(request(app).post("/api/admin/akun")).send({ role: "GURU", idGuru, username: USERNAME_GURU });
    expect(res.status).toBe(201);
    expect(res.body.passwordSementara).toMatch(/^.{12}$/);
    idAkunGuru = res.body.id;
    passwordGuru = res.body.passwordSementara;

    const masuk = await login(USERNAME_GURU, passwordGuru);
    expect(masuk.status).toBe(200);
    expect(masuk.body.harusGantiPassword).toBe(true);
  });

  it("tidak bisa membuat 2 akun untuk guru yang sama → 409", async () => {
    const res = await admin(request(app).post("/api/admin/akun")).send({ role: "GURU", idGuru, username: "uji.guru.kedua" });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Guru ini sudah memiliki akun.");
  });

  it("buat akun admin baru", async () => {
    const res = await admin(request(app).post("/api/admin/akun")).send({ role: "ADMIN", nama: "Admin Uji", username: USERNAME_ADMIN });
    expect(res.status).toBe(201);
    expect((await login(USERNAME_ADMIN, res.body.passwordSementara)).status).toBe(200);
  });

  it("buat akun orang tua (login via NIK); username tidak bisa diubah untuk orang tua", async () => {
    const kandidat = await admin(request(app).get("/api/admin/akun/kandidat").query({ role: "ORANG_TUA" }));
    expect(kandidat.body.length).toBeGreaterThan(0);
    idOrangTuaUji = kandidat.body[0].id;
    const ortu = await prisma.orangTua.findUniqueOrThrow({ where: { id: idOrangTuaUji! } });

    const res = await admin(request(app).post("/api/admin/akun")).send({ role: "ORANG_TUA", idOrangTua: idOrangTuaUji });
    expect(res.status).toBe(201);
    expect((await login(ortu.nik, res.body.passwordSementara)).status).toBe(200);

    const ubahUsername = await admin(request(app).patch(`/api/admin/akun/${res.body.id}`)).send({ username: "uji.ortu" });
    expect(ubahUsername.status).toBe(422);
  });

  it("nonaktifkan akun → tidak bisa login (403); aktifkan lagi → bisa", async () => {
    const nonaktif = await admin(request(app).patch(`/api/admin/akun/${idAkunGuru}`)).send({ status: "NONAKTIF" });
    expect(nonaktif.status).toBe(200);
    expect((await login(USERNAME_GURU, passwordGuru)).status).toBe(403);

    await admin(request(app).patch(`/api/admin/akun/${idAkunGuru}`)).send({ status: "AKTIF" });
    expect((await login(USERNAME_GURU, passwordGuru)).status).toBe(200);
  });

  it("reset password → password lama gagal, password sementara berhasil & wajib ganti", async () => {
    const res = await admin(request(app).post(`/api/admin/akun/${idAkunGuru}/reset-password`));
    expect(res.status).toBe(200);
    expect((await login(USERNAME_GURU, passwordGuru)).status).toBe(401);
    const masuk = await login(USERNAME_GURU, res.body.passwordSementara);
    expect(masuk.status).toBe(200);
    expect(masuk.body.harusGantiPassword).toBe(true);
  });

  it("hapus akun guru → profil guru tetap ada tanpa akun", async () => {
    const res = await admin(request(app).delete(`/api/admin/akun/${idAkunGuru}`));
    expect(res.status).toBe(200);
    expect(await prisma.akun.findUnique({ where: { id: idAkunGuru } })).toBeNull();
    expect((await prisma.guru.findUniqueOrThrow({ where: { id: idGuru } })).idAkun).toBeNull();
  });
});

describe("Fase 8 — pengaman akun sendiri", () => {
  it("admin tidak bisa menonaktifkan atau menghapus akunnya sendiri", async () => {
    const nonaktif = await admin(request(app).patch(`/api/admin/akun/${idAdminSendiri}`)).send({ status: "NONAKTIF" });
    expect(nonaktif.status).toBe(422);
    const hapus = await admin(request(app).delete(`/api/admin/akun/${idAdminSendiri}`));
    expect(hapus.status).toBe(422);
    expect((await prisma.akun.findUniqueOrThrow({ where: { id: idAdminSendiri } })).status).toBe("AKTIF");
  });

  it("log aktivitas mencatat setiap aksi dengan jenis yang benar", async () => {
    const jenis = (await prisma.logAktivitas.findMany({ where: { idAkun: idAdminSendiri }, select: { jenis: true } })).map((l) => l.jenis);
    for (const j of ["BUAT_AKUN", "UBAH_AKUN", "RESET_PASSWORD", "HAPUS_AKUN"] as const) expect(jenis).toContain(j);
  });
});
