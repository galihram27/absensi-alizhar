import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { keTanggalDb, tambahHari, tanggalHariIni } from "../../src/lib/waktu.js";
import { FOLDER_LAMPIRAN_IZIN, hapusBerkas } from "../../src/middleware/uploadLampiran.js";
import { izinDisetujui } from "../../src/modules/guru-ampu/absensi/absensi.repository.js";

const app = createApp();
// Periode uji jauh di depan agar tidak bertumpang dengan pengajuan dari seed.
const HARI_INI = tanggalHariIni(new Date());
const MULAI = tambahHari(HARI_INI, 40);

const PDF_KECIL = Buffer.from("%PDF-1.4\n% lampiran uji\n");
const idPengajuanUji: number[] = [];

let cookieOrtu: string;
let cookieOrtuLain: string;
let cookieWali: string;
let cookieWaliLain: string;
let cookieAdmin: string;
let idAkunWali: number;
let idAnak: number;
let idAnakLain: number;

function cookie(sub: number, role: "ADMIN" | "GURU" | "ORANG_TUA") {
  return `token=${buatToken({ sub, role }, false)}`;
}

function ajukan(data: Record<string, string>, lampiran?: { isi: Buffer; nama: string; tipe: string }) {
  let req = request(app).post("/api/orang-tua/izin").set("Cookie", cookieOrtu);
  for (const [kunci, nilai] of Object.entries(data)) req = req.field(kunci, nilai);
  if (lampiran) req = req.attach("lampiran", lampiran.isi, { filename: lampiran.nama, contentType: lampiran.tipe });
  return req;
}

function dataIzin(ubah: Partial<Record<string, string>> = {}) {
  return {
    idMurid: String(idAnak),
    jenis: "SAKIT",
    tanggalMulai: MULAI,
    tanggalSelesai: MULAI,
    alasan: "Demam sejak semalam, perlu istirahat di rumah.",
    ...ubah,
  } as Record<string, string>;
}

function jumlahBerkasLampiran() {
  return existsSync(FOLDER_LAMPIRAN_IZIN) ? readdirSync(FOLDER_LAMPIRAN_IZIN).length : 0;
}

beforeAll(async () => {
  const demo = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" }, include: { anak: { orderBy: { idMurid: "asc" } } } });
  cookieOrtu = cookie(demo.idAkun!, "ORANG_TUA");
  idAnak = demo.anak[0]!.idMurid;
  idAnakLain = demo.anak[1]!.idMurid;

  const ortuLain = await prisma.orangTua.findFirstOrThrow({ where: { idAkun: { not: null }, id: { not: demo.id } } });
  cookieOrtuLain = cookie(ortuLain.idAkun!, "ORANG_TUA");

  const anak = await prisma.murid.findUniqueOrThrow({ where: { id: idAnak }, include: { kelas: { include: { waliKelas: true } } } });
  idAkunWali = anak.kelas.waliKelas!.idAkun!;
  cookieWali = cookie(idAkunWali, "GURU");
  const waliLain = await prisma.guru.findFirstOrThrow({
    where: { idAkun: { not: null }, id: { not: anak.kelas.waliKelas!.id }, kelasWali: { some: {} } },
  });
  cookieWaliLain = cookie(waliLain.idAkun!, "GURU");

  const admin = await prisma.akun.findFirstOrThrow({ where: { role: "ADMIN", status: "AKTIF" } });
  cookieAdmin = cookie(admin.id, "ADMIN");
});

afterAll(async () => {
  const pengajuan = await prisma.pengajuanIzin.findMany({ where: { id: { in: idPengajuanUji } } });
  for (const p of pengajuan) if (p.lampiranPath) await hapusBerkas(path.join(FOLDER_LAMPIRAN_IZIN, p.lampiranPath));
  await prisma.notifikasi.deleteMany({ where: { idMurid: { in: [idAnak, idAnakLain] }, jenis: { in: ["PENGAJUAN_IZIN_BARU", "IZIN_DISETUJUI", "IZIN_DITOLAK"] }, waktu: { gte: new Date(Date.now() - 3_600_000) } } });
  await prisma.logAktivitas.deleteMany({ where: { entitas: "pengajuan_izin", idEntitas: { in: idPengajuanUji } } });
  await prisma.pengajuanIzin.deleteMany({ where: { id: { in: idPengajuanUji } } });
  await prisma.akun.update({ where: { id: idAkunWali }, data: { status: "AKTIF" } });
  await prisma.$disconnect();
});

describe("Fase 14 — orang tua mengajukan izin", () => {
  let idDenganLampiran: number;

  it("kirim dengan lampiran PDF → 201; muncul di daftar orang tua & wali kelas; wali dapat notifikasi", async () => {
    const res = await ajukan(dataIzin(), { isi: PDF_KECIL, nama: "Surat Dokter.pdf", tipe: "application/pdf" });
    expect(res.status).toBe(201);
    idDenganLampiran = res.body.id;
    idPengajuanUji.push(idDenganLampiran);
    expect(res.body).toMatchObject({ status: "MENUNGGU", jenis: "SAKIT", lampiran: { nama: "Surat Dokter.pdf", mime: "application/pdf" } });

    const daftarOrtu = await request(app).get("/api/orang-tua/izin").query({ idMurid: idAnak }).set("Cookie", cookieOrtu);
    expect(daftarOrtu.body.pengajuan.map((p: { id: number }) => p.id)).toContain(idDenganLampiran);

    const daftarWali = await request(app).get("/api/guru/izin").query({ status: "MENUNGGU", limit: 100 }).set("Cookie", cookieWali);
    expect(daftarWali.status).toBe(200);
    expect(daftarWali.body.data.map((p: { id: number }) => p.id)).toContain(idDenganLampiran);

    const notif = await prisma.notifikasi.findFirst({ where: { idAkun: idAkunWali, jenis: "PENGAJUAN_IZIN_BARU", idMurid: idAnak }, orderBy: { id: "desc" } });
    expect(notif).not.toBeNull();
    const log = await prisma.logAktivitas.findFirst({ where: { jenis: "AJUKAN_IZIN", idEntitas: idDenganLampiran } });
    expect(log).not.toBeNull();
  });

  it("periode bertumpang dengan pengajuan yang menunggu → 409", async () => {
    const res = await ajukan(dataIzin({ jenis: "IZIN_KELUARGA" }));
    expect(res.status).toBe(409);
  });

  it("file > 5 MB, tipe salah, atau isi palsu → 400 dan file tidak tertinggal", async () => {
    const sebelum = jumlahBerkasLampiran();
    const besar = Buffer.concat([PDF_KECIL, Buffer.alloc(5 * 1024 * 1024)]);
    const tanggalLain = dataIzin({ idMurid: String(idAnakLain) });

    const terlaluBesar = await ajukan(tanggalLain, { isi: besar, nama: "besar.pdf", tipe: "application/pdf" });
    expect(terlaluBesar.status).toBe(400);
    expect(terlaluBesar.body.message).toBe("Ukuran lampiran maksimal 5 MB.");

    const tipeSalah = await ajukan(tanggalLain, { isi: Buffer.from("halo"), nama: "catatan.txt", tipe: "text/plain" });
    expect(tipeSalah.status).toBe(400);

    const isiPalsu = await ajukan(tanggalLain, { isi: Buffer.from("bukan gambar"), nama: "foto.png", tipe: "image/png" });
    expect(isiPalsu.status).toBe(400);

    // Validasi gagal setelah file tersimpan → file dihapus lagi.
    const alasanKosong = await ajukan({ ...tanggalLain, alasan: "" }, { isi: PDF_KECIL, nama: "a.pdf", tipe: "application/pdf" });
    expect(alasanKosong.status).toBe(400);

    await new Promise((r) => setTimeout(r, 100));
    expect(jumlahBerkasLampiran()).toBe(sebelum);
  });

  it("aturan tanggal: selesai < mulai, mundur > 7 hari; sakit > 2 hari tanpa lampiran → 400", async () => {
    const terbalik = await ajukan(dataIzin({ idMurid: String(idAnakLain), tanggalSelesai: tambahHari(MULAI, -1) }));
    expect(terbalik.status).toBe(400);

    const mundur = tambahHari(HARI_INI, -8);
    const terlaluLama = await ajukan(dataIzin({ idMurid: String(idAnakLain), tanggalMulai: mundur, tanggalSelesai: mundur }));
    expect(terlaluLama.status).toBe(400);

    const sakitTigaHari = await ajukan(dataIzin({ idMurid: String(idAnakLain), tanggalSelesai: tambahHari(MULAI, 2) }));
    expect(sakitTigaHari.status).toBe(400);
    expect(sakitTigaHari.body.message).toMatch(/wajib melampirkan/);
  });

  it("orang tua tidak bisa mengajukan untuk murid yang bukan anaknya → 403", async () => {
    const bukanAnak = await prisma.murid.findFirstOrThrow({ where: { aktif: true, id: { notIn: [idAnak, idAnakLain] } } });
    const res = await ajukan(dataIzin({ idMurid: String(bukanAnak.id) }));
    expect(res.status).toBe(403);
  });

  it("lampiran: tanpa login 401, orang tua lain 403, wali kelas lain 403; pemilik/wali/admin 200", async () => {
    const url = `/api/izin/${idDenganLampiran}/lampiran`;
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(url).set("Cookie", cookieOrtuLain)).status).toBe(403);
    expect((await request(app).get(url).set("Cookie", cookieWaliLain)).status).toBe(403);
    for (const c of [cookieOrtu, cookieWali, cookieAdmin]) {
      const res = await request(app).get(url).set("Cookie", c);
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/application\/pdf/);
    }
  });

  it("wali kelas lain tidak melihat & tidak bisa memverifikasi; admin tidak bisa memverifikasi rombel berwali", async () => {
    const daftar = await request(app).get("/api/guru/izin").query({ limit: 100 }).set("Cookie", cookieWaliLain);
    expect(daftar.body.data.map((p: { id: number }) => p.id)).not.toContain(idDenganLampiran);

    const patch = await request(app).patch(`/api/guru/izin/${idDenganLampiran}`).set("Cookie", cookieWaliLain).send({ status: "DISETUJUI" });
    expect(patch.status).toBe(403);

    const admin = await request(app).patch(`/api/admin/izin/${idDenganLampiran}`).set("Cookie", cookieAdmin).send({ status: "DISETUJUI" });
    expect(admin.status).toBe(403);
  });

  it("tolak tanpa catatan → 400", async () => {
    const res = await request(app).patch(`/api/guru/izin/${idDenganLampiran}`).set("Cookie", cookieWali).send({ status: "DITOLAK" });
    expect(res.status).toBe(400);
  });

  it("wali kelas menyetujui → notifikasi orang tua, log, prefill absensi; verifikasi kedua → 409", async () => {
    const res = await request(app).patch(`/api/guru/izin/${idDenganLampiran}`).set("Cookie", cookieWali).send({ status: "DISETUJUI", catatan: "Semoga lekas sembuh." });
    expect(res.status).toBe(200);
    expect(res.body.pengajuan).toMatchObject({ status: "DISETUJUI", verifikasi: { catatan: "Semoga lekas sembuh." } });
    expect(res.body.peringatanAlfa).toEqual([]);

    const notif = await prisma.notifikasi.findFirst({ where: { jenis: "IZIN_DISETUJUI", idMurid: idAnak }, orderBy: { id: "desc" } });
    expect(notif).not.toBeNull();
    expect(await prisma.logAktivitas.count({ where: { jenis: "VERIFIKASI_IZIN", idEntitas: idDenganLampiran } })).toBe(1);

    const prefill = await izinDisetujui([idAnak], keTanggalDb(MULAI));
    expect(prefill).toEqual([{ idMurid: idAnak, jenis: "SAKIT" }]);

    const ulang = await request(app).patch(`/api/guru/izin/${idDenganLampiran}`).set("Cookie", cookieWali).send({ status: "DITOLAK", catatan: "x" });
    expect(ulang.status).toBe(409);
  });

  it("rombel tanpa wali kelas berakun aktif → notifikasi ke admin dan admin yang memverifikasi", async () => {
    await prisma.akun.update({ where: { id: idAkunWali }, data: { status: "NONAKTIF" } });
    const mulai = tambahHari(MULAI, 7);
    const res = await ajukan(dataIzin({ jenis: "DISPENSASI", tanggalMulai: mulai, tanggalSelesai: mulai }));
    expect(res.status).toBe(201);
    idPengajuanUji.push(res.body.id);

    const notifAdmin = await prisma.notifikasi.findFirst({ where: { jenis: "PENGAJUAN_IZIN_BARU", idMurid: idAnak, tautan: "/admin/izin" } });
    expect(notifAdmin).not.toBeNull();

    const daftar = await request(app).get("/api/admin/izin").query({ status: "MENUNGGU", limit: 100 }).set("Cookie", cookieAdmin);
    const baris = daftar.body.data.find((p: { id: number }) => p.id === res.body.id);
    expect(baris.bisaDiverifikasi).toBe(true);

    const tolak = await request(app).patch(`/api/admin/izin/${res.body.id}`).set("Cookie", cookieAdmin).send({ status: "DITOLAK", catatan: "Surat tugas belum ada." });
    expect(tolak.status).toBe(200);
    expect(tolak.body.pengajuan.status).toBe("DITOLAK");
    await prisma.akun.update({ where: { id: idAkunWali }, data: { status: "AKTIF" } });
  });
});
