import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

// Butuh database berisi data seed (`npm run db:reset`). Akun demo dari prisma/seed.ts.
const ADMIN = { identifier: "admin", password: "Admin123!" };
const GURU = { identifier: "guru.budi", password: "Guru123!" };
const GURU_NONAKTIF = { identifier: "guru.nonaktif", password: "Guru123!" };
const ORTU = { identifier: "3171000000000001", password: "OrangTua123!" };

function ambilCookie(res: request.Response): string {
  const cookies = res.headers["set-cookie"] as unknown as string[] | undefined;
  const token = cookies?.find((c) => c.startsWith("token="));
  if (!token) throw new Error("Cookie token tidak di-set");
  return token.split(";")[0]!;
}

async function loginSebagai(app: ReturnType<typeof createApp>, kredensial: { identifier: string; password: string }) {
  const res = await request(app).post("/api/auth/login").send(kredensial);
  expect(res.status).toBe(200);
  return ambilCookie(res);
}

describe("Fase 3 — autentikasi", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe("POST /api/auth/login", () => {
    const app = createApp();

    it("admin & guru login pakai username → 200 + cookie httpOnly", async () => {
      for (const k of [ADMIN, GURU]) {
        const res = await request(app).post("/api/auth/login").send(k);
        expect(res.status).toBe(200);
        const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!;
        expect(cookie).toMatch(/HttpOnly/i);
        expect(cookie).toMatch(/SameSite=Lax/i);
        expect(cookie).not.toMatch(/Max-Age/i); // tanpa "ingat perangkat" → cookie sesi
      }
    });

    it("username tidak peka huruf besar/kecil", async () => {
      const res = await request(app).post("/api/auth/login").send({ ...GURU, identifier: "GURU.Budi" });
      expect(res.status).toBe(200);
    });

    it("orang tua login pakai NIK → 200, profil berisi anak tanpa NIK", async () => {
      const res = await request(app).post("/api/auth/login").send(ORTU);
      expect(res.status).toBe(200);
      expect(res.body.role).toBe("ORANG_TUA");
      expect(res.body.anak).toHaveLength(2);
      expect(JSON.stringify(res.body)).not.toContain(ORTU.identifier);
    });

    it("ingat perangkat → cookie 30 hari", async () => {
      const res = await request(app).post("/api/auth/login").send({ ...ADMIN, ingatPerangkat: true });
      const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!;
      expect(cookie).toMatch(/Max-Age=2592000/);
    });

    it("guru mencoba login pakai NIK & orang tua pakai username → 401", async () => {
      const guruPakaiNik = await request(app).post("/api/auth/login").send({ identifier: "1977040620031210", password: GURU.password });
      expect(guruPakaiNik.status).toBe(401);
      const ortuPakaiUsername = await request(app).post("/api/auth/login").send({ identifier: "raisa", password: ORTU.password });
      expect(ortuPakaiUsername.status).toBe(401);
    });

    it("password salah → 401 pesan generik; akun nonaktif → 403", async () => {
      const salah = await request(app).post("/api/auth/login").send({ ...GURU, password: "salah-sekali" });
      expect(salah.status).toBe(401);
      expect(salah.body.message).toBe("Username/NIK atau password salah.");

      const nonaktif = await request(app).post("/api/auth/login").send(GURU_NONAKTIF);
      expect(nonaktif.status).toBe(403);
      expect(nonaktif.body.message).toBe("Akun Anda dinonaktifkan. Hubungi admin sekolah.");
    });

    it("body tidak lengkap → 400 dengan pesan Bahasa Indonesia", async () => {
      const res = await request(app).post("/api/auth/login").send({ identifier: "" });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Username/NIK wajib diisi.");
    });

    it("response login & me tidak pernah memuat password_hash", async () => {
      const res = await request(app).post("/api/auth/login").send(ADMIN);
      const teks = JSON.stringify(res.body);
      expect(teks).not.toMatch(/passwordHash|password_hash/i);
      expect(teks).not.toMatch(/\$2[aby]\$/); // tidak ada hash bcrypt di mana pun

      const me = await request(app).get("/api/auth/me").set("Cookie", ambilCookie(res));
      expect(JSON.stringify(me.body)).not.toMatch(/passwordHash|password_hash|\$2[aby]\$/i);
    });
  });

  describe("rate limit", () => {
    it("percobaan gagal ke-11 dalam 15 menit → 429", async () => {
      const app = createApp(); // penyimpanan rate limit baru
      const kredensial = { identifier: "guru.budi", password: "salah" };
      for (let i = 1; i <= 10; i++) {
        const res = await request(app).post("/api/auth/login").send(kredensial);
        expect(res.status).toBe(401);
      }
      const kesebelas = await request(app).post("/api/auth/login").send(kredensial);
      expect(kesebelas.status).toBe(429);
      expect(kesebelas.body.message).toMatch(/Terlalu banyak percobaan/);
    });
  });

  describe("GET /api/auth/me & proteksi role", () => {
    const app = createApp();

    it("tanpa cookie → 401", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
    });

    it("cookie palsu → 401", async () => {
      const res = await request(app).get("/api/auth/me").set("Cookie", "token=bukan.jwt.asli");
      expect(res.status).toBe(401);
    });

    it("guru.budi: profil guru, piket, wali kelas 7A, mapel Matematika", async () => {
      const cookie = await loginSebagai(app, GURU);
      const res = await request(app).get("/api/auth/me").set("Cookie", cookie);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ username: "guru.budi", role: "GURU", isGuruPiket: true, isWaliKelas: true });
      expect(res.body.guru).toMatchObject({ mapel: ["Matematika"], kelasWali: ["7A"] });
      expect(res.body.guru.nip).toMatch(/^\d{18}$/);
    });

    it("GURU ke /api/admin/* → 403; ORANG_TUA ke /api/guru/* & /api/piket/* → 403", async () => {
      const cookieGuru = await loginSebagai(app, GURU);
      expect((await request(app).get("/api/admin/dashboard").set("Cookie", cookieGuru)).status).toBe(403);

      const cookieOrtu = await loginSebagai(app, ORTU);
      expect((await request(app).get("/api/guru/dashboard").set("Cookie", cookieOrtu)).status).toBe(403);
      expect((await request(app).get("/api/piket/dashboard").set("Cookie", cookieOrtu)).status).toBe(403);
    });

    it("ADMIN lolos proteksi /api/admin (alamat tak dikenal → 404, bukan 401/403)", async () => {
      const cookie = await loginSebagai(app, ADMIN);
      expect((await request(app).get("/api/admin/tidak-ada").set("Cookie", cookie)).status).toBe(404);
    });

    it("guru piket lolos proteksi /api/piket", async () => {
      const cookie = await loginSebagai(app, GURU);
      expect((await request(app).get("/api/piket/dashboard").set("Cookie", cookie)).status).toBe(404);
    });

    it("token akun yang kemudian dinonaktifkan langsung ditolak (403)", async () => {
      const akun = await prisma.akun.findUniqueOrThrow({ where: { username: "guru.budi" } });
      const cookie = await loginSebagai(app, GURU);
      await prisma.akun.update({ where: { id: akun.id }, data: { status: "NONAKTIF" } });
      try {
        expect((await request(app).get("/api/auth/me").set("Cookie", cookie)).status).toBe(403);
      } finally {
        await prisma.akun.update({ where: { id: akun.id }, data: { status: "AKTIF" } });
      }
    });

    it("logout menghapus cookie", async () => {
      const res = await request(app).post("/api/auth/logout");
      expect(res.status).toBe(200);
      const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("token="))!;
      expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
    });
  });

  describe("POST /api/auth/change-password", () => {
    const app = createApp();
    let idAkun: number;
    let username: string;
    let hashAsli: string;

    beforeAll(async () => {
      // Pakai akun guru aktif selain guru.budi supaya akun demo tidak terganggu.
      const akun = await prisma.akun.findFirstOrThrow({
        where: { role: "GURU", status: "AKTIF", username: { notIn: ["guru.budi"] } },
        orderBy: { id: "asc" },
      });
      idAkun = akun.id;
      username = akun.username!;
      hashAsli = akun.passwordHash;
    });

    afterAll(async () => {
      await prisma.akun.update({ where: { id: idAkun }, data: { passwordHash: hashAsli, harusGantiPassword: false } });
    });

    it("password baru < 8 karakter → 400", async () => {
      const cookie = await loginSebagai(app, { identifier: username, password: "Guru123!" });
      const res = await request(app)
        .post("/api/auth/change-password")
        .set("Cookie", cookie)
        .send({ passwordLama: "Guru123!", passwordBaru: "pendek" });
      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Password baru minimal 8 karakter.");
    });

    it("ganti password → password lama tidak berlaku, password baru bisa login, tersimpan sebagai hash", async () => {
      const cookie = await loginSebagai(app, { identifier: username, password: "Guru123!" });
      const res = await request(app)
        .post("/api/auth/change-password")
        .set("Cookie", cookie)
        .send({ passwordLama: "Guru123!", passwordBaru: "PasswordBaru2026" });
      expect(res.status).toBe(200);

      expect((await request(app).post("/api/auth/login").send({ identifier: username, password: "Guru123!" })).status).toBe(401);
      expect((await request(app).post("/api/auth/login").send({ identifier: username, password: "PasswordBaru2026" })).status).toBe(200);

      const akun = await prisma.akun.findUniqueOrThrow({ where: { id: idAkun } });
      expect(akun.passwordHash).not.toBe("PasswordBaru2026");
      expect(akun.passwordHash).toMatch(/^\$2[aby]\$/);
    });
  });
});
