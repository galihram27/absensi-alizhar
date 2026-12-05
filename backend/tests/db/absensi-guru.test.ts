import type { Hari, StatusPelajaran } from "@prisma/client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { buatToken } from "../../src/lib/token.js";
import { jamDariKolomTime, keTanggalDb, keWaktuJakarta, tambahHari, tanggalPadaPekan } from "../../src/lib/waktu.js";
import * as absensi from "../../src/modules/guru-ampu/absensi/absensi.service.js";

const app = createApp();
// Pekan lampau (Senin 16 Mar 2026) di luar rentang data seed; semua data test dibersihkan di afterAll.
const SENIN_UJI = "2026-03-16";
const JUMAT_UJI = tambahHari(SENIN_UJI, 4);

type Sesi = { idJadwal: number; idKelas: number; tanggal: string; jamMulai: string; idAkunGuru: number; idGuru: number };

let sesiBudi: Sesi;
let cookieBudi: string;
let cookieGuruLain: string;

function cookieUntuk(idAkun: number) {
  // Token dibuat langsung agar test tidak bergantung pada password demo.
  return `token=${buatToken({ sub: idAkun, role: "GURU" }, false)}`;
}

/** Sesi uji = jadwal itu pada pekan uji; `sekarang` = tepat saat jam mulai. */
function sesiDariJadwal(jadwal: { id: number; idKelas: number; hari: Hari; jamMulai: Date; idGuru: number }, idAkunGuru: number): Sesi {
  return {
    idJadwal: jadwal.id,
    idKelas: jadwal.idKelas,
    tanggal: tanggalPadaPekan(SENIN_UJI, jadwal.hari),
    jamMulai: jamDariKolomTime(jadwal.jamMulai),
    idAkunGuru,
    idGuru: jadwal.idGuru,
  };
}

function waktuSesi(sesi: Sesi, menitSetelahMulai = 0) {
  return new Date(keWaktuJakarta(sesi.tanggal, sesi.jamMulai).getTime() + menitSetelahMulai * 60_000);
}

async function entriSemua(sesi: Sesi, status: StatusPelajaran = "HADIR") {
  const murid = await prisma.murid.findMany({ where: { idKelas: sesi.idKelas, aktif: true }, select: { id: true } });
  return murid.map((m): { idMurid: number; status: StatusPelajaran } => ({ idMurid: m.id, status }));
}

async function hapusDataUji() {
  const rentang = { gte: keTanggalDb(SENIN_UJI), lte: keTanggalDb(JUMAT_UJI) };
  await prisma.absensiPelajaran.deleteMany({ where: { tanggal: rentang } });
  await prisma.notifikasi.deleteMany({
    where: { jenis: "ALFA", waktu: { gte: keWaktuJakarta(SENIN_UJI, "00:00"), lt: keWaktuJakarta(tambahHari(JUMAT_UJI, 1), "00:00") } },
  });
  await prisma.pengajuanIzin.deleteMany({ where: { alasan: "Data uji Fase 11" } });
  await prisma.logAktivitas.deleteMany({ where: { jenis: "SUBMIT_ABSENSI", deskripsi: { contains: "Mar 2026" } } });
}

beforeAll(async () => {
  await hapusDataUji();
  const budi = await prisma.guru.findFirstOrThrow({ where: { akun: { username: "guru.budi" } } });
  const jadwalSenin = await prisma.jadwal.findFirstOrThrow({ where: { idGuru: budi.id, hari: "SENIN" }, orderBy: { jamMulai: "asc" } });
  sesiBudi = sesiDariJadwal(jadwalSenin, budi.idAkun!);
  cookieBudi = cookieUntuk(budi.idAkun!);

  const guruLain = await prisma.guru.findFirstOrThrow({ where: { id: { not: budi.id }, akun: { status: "AKTIF" } } });
  cookieGuruLain = cookieUntuk(guruLain.idAkun!);
});

afterAll(async () => {
  await hapusDataUji();
  await prisma.$disconnect();
});

describe("Fase 11 — akses absensi pelajaran", () => {
  it("guru lain → 403; jadwal tidak ada → 404", async () => {
    const res = await request(app).get(`/api/guru/absensi/${sesiBudi.idJadwal}`).query({ tanggal: sesiBudi.tanggal }).set("Cookie", cookieGuruLain);
    expect(res.status).toBe(403);
    const tidakAda = await request(app).get("/api/guru/absensi/999999").query({ tanggal: sesiBudi.tanggal }).set("Cookie", cookieBudi);
    expect(tidakAda.status).toBe(404);
  });

  it("tanggal yang harinya tidak cocok dengan jadwal → 400", async () => {
    const res = await request(app).get(`/api/guru/absensi/${sesiBudi.idJadwal}`).query({ tanggal: tambahHari(sesiBudi.tanggal, 1) }).set("Cookie", cookieBudi);
    expect(res.status).toBe(400);
  });

  it("dibuka mulai 10 menit sebelum sesi", async () => {
    await expect(absensi.ambil(sesiBudi.idAkunGuru, sesiBudi.idJadwal, sesiBudi.tanggal, waktuSesi(sesiBudi, -11))).rejects.toMatchObject({ status: 403 });
    const hasil = await absensi.ambil(sesiBudi.idAkunGuru, sesiBudi.idJadwal, sesiBudi.tanggal, waktuSesi(sesiBudi, -10));
    expect(hasil.akses).toBe("TERBUKA");
    expect(hasil.murid.length).toBe(await prisma.murid.count({ where: { idKelas: sesiBudi.idKelas, aktif: true } }));
  });
});

describe("Fase 11 — simpan absensi", () => {
  it("semua murid wajib punya status → 400 bila kurang satu", async () => {
    const entri = (await entriSemua(sesiBudi)).slice(1);
    await expect(absensi.simpan(sesiBudi.idAkunGuru, sesiBudi.idJadwal, { tanggal: sesiBudi.tanggal, entri }, waktuSesi(sesiBudi))).rejects.toMatchObject({
      status: 400,
    });
  });

  it("simpan lalu buka ulang menampilkan status tersimpan", async () => {
    const entri = await entriSemua(sesiBudi);
    entri[0]!.status = "SAKIT";
    await absensi.simpan(sesiBudi.idAkunGuru, sesiBudi.idJadwal, { tanggal: sesiBudi.tanggal, entri }, waktuSesi(sesiBudi, 5));

    const dibukaUlang = await absensi.ambil(sesiBudi.idAkunGuru, sesiBudi.idJadwal, sesiBudi.tanggal, waktuSesi(sesiBudi, 30));
    expect(dibukaUlang.sudahDisimpan).toBe(true);
    expect(dibukaUlang.murid.find((m) => m.idMurid === entri[0]!.idMurid)?.status).toBe("SAKIT");
    expect(dibukaUlang.murid.filter((m) => m.status === "HADIR")).toHaveLength(entri.length - 1);
    expect(await prisma.logAktivitas.count({ where: { jenis: "SUBMIT_ABSENSI", deskripsi: { contains: "16 Mar 2026" } } })).toBeGreaterThan(0);
  });

  it("setelah hari berganti: terkunci (dibuka read-only, simpan → 403)", async () => {
    const besok = keWaktuJakarta(tambahHari(sesiBudi.tanggal, 1), "00:00");
    const hasil = await absensi.ambil(sesiBudi.idAkunGuru, sesiBudi.idJadwal, sesiBudi.tanggal, besok);
    expect(hasil.akses).toBe("TERKUNCI");

    const entri = await entriSemua(sesiBudi);
    await expect(absensi.simpan(sesiBudi.idAkunGuru, sesiBudi.idJadwal, { tanggal: sesiBudi.tanggal, entri }, besok)).rejects.toMatchObject({ status: 403 });

    // Lewat HTTP (jam sungguhan, tanggal uji sudah lewat) juga ditolak.
    const res = await request(app).put(`/api/guru/absensi/${sesiBudi.idJadwal}`).send({ tanggal: sesiBudi.tanggal, entri }).set("Cookie", cookieBudi);
    expect(res.status).toBe(403);
  });

  it("prefill: murid dengan izin disetujui otomatis Izin/Sakit (Dispensasi → Izin)", async () => {
    const relasi = await prisma.orangTuaMurid.findFirstOrThrow({ where: { murid: { idKelas: sesiBudi.idKelas, aktif: true } } });
    await prisma.pengajuanIzin.create({
      data: {
        idOrangTua: relasi.idOrangTua,
        idMurid: relasi.idMurid,
        jenis: "DISPENSASI",
        tanggalMulai: keTanggalDb(SENIN_UJI),
        tanggalSelesai: keTanggalDb(JUMAT_UJI),
        alasan: "Data uji Fase 11",
        status: "DISETUJUI",
      },
    });
    await prisma.absensiPelajaran.deleteMany({ where: { idJadwal: sesiBudi.idJadwal, tanggal: keTanggalDb(sesiBudi.tanggal) } });

    const hasil = await absensi.ambil(sesiBudi.idAkunGuru, sesiBudi.idJadwal, sesiBudi.tanggal, waktuSesi(sesiBudi));
    expect(hasil.murid.find((m) => m.idMurid === relasi.idMurid)).toMatchObject({ status: "IZIN", izinDisetujui: "DISPENSASI" });
  });
});

describe("Fase 11 — notifikasi Alfa ke orang tua demo", () => {
  it("Alfa memunculkan satu notifikasi per hari di akun orang tua", async () => {
    const ortuDemo = await prisma.orangTua.findUniqueOrThrow({ where: { nik: "3171000000000001" }, include: { anak: true } });
    const idAnak = ortuDemo.anak[0]!.idMurid;
    const anak = await prisma.murid.findUniqueOrThrow({ where: { id: idAnak } });
    // Jadwal kelas anak yang gurunya punya akun aktif (seed: tidak semua guru berakun).
    const jadwal = await prisma.jadwal.findFirstOrThrow({
      where: { idKelas: anak.idKelas, guru: { akun: { status: "AKTIF" } } },
      include: { guru: true },
    });
    const sesi = sesiDariJadwal(jadwal, jadwal.guru.idAkun!);
    const hitungNotif = () =>
      prisma.notifikasi.count({
        where: {
          idAkun: ortuDemo.idAkun!,
          idMurid: idAnak,
          jenis: "ALFA",
          waktu: { gte: keWaktuJakarta(sesi.tanggal, "00:00"), lt: keWaktuJakarta(tambahHari(sesi.tanggal, 1), "00:00") },
        },
      });

    const entri = await entriSemua(sesi);
    const simpanDengan = async (status: "HADIR" | "ALFA", menit: number) => {
      entri.find((e) => e.idMurid === idAnak)!.status = status;
      await absensi.simpan(sesi.idAkunGuru, sesi.idJadwal, { tanggal: sesi.tanggal, entri }, waktuSesi(sesi, menit));
    };

    await simpanDengan("ALFA", 5);
    expect(await hitungNotif()).toBe(1);

    // Simpan ulang, diubah ke Hadir lalu Alfa lagi: tetap satu notifikasi di hari itu.
    await simpanDengan("ALFA", 10);
    await simpanDengan("HADIR", 15);
    await simpanDengan("ALFA", 20);
    expect(await hitungNotif()).toBe(1);
  });
});

describe("Fase 11 — riwayat absensi", () => {
  it("rekap riwayat cocok dengan data; detail & ekspor sesi; guru lain → 403", async () => {
    const entri = await entriSemua(sesiBudi);
    entri[0]!.status = "ALFA";
    entri[1]!.status = "IZIN";
    await absensi.simpan(sesiBudi.idAkunGuru, sesiBudi.idJadwal, { tanggal: sesiBudi.tanggal, entri }, waktuSesi(sesiBudi, 5));

    const res = await request(app).get("/api/guru/riwayat").query({ dari: SENIN_UJI, sampai: JUMAT_UJI }).set("Cookie", cookieBudi);
    expect(res.status).toBe(200);
    const baris = res.body.data.find((s: { idJadwal: number }) => s.idJadwal === sesiBudi.idJadwal);
    expect(baris).toMatchObject({ tanggal: sesiBudi.tanggal, total: entri.length, hadir: entri.length - 2, izin: 1, sakit: 0, alfa: 1 });

    const detail = await request(app).get(`/api/guru/riwayat/${sesiBudi.idJadwal}/${sesiBudi.tanggal}`).set("Cookie", cookieBudi);
    expect(detail.status).toBe(200);
    expect(detail.body.murid).toHaveLength(entri.length);

    const pdf = await request(app).get(`/api/guru/riwayat/${sesiBudi.idJadwal}/${sesiBudi.tanggal}/export`).query({ format: "pdf" }).set("Cookie", cookieBudi);
    expect(pdf.status).toBe(200);
    expect(pdf.headers["content-type"]).toBe("application/pdf");

    const lain = await request(app).get(`/api/guru/riwayat/${sesiBudi.idJadwal}/${sesiBudi.tanggal}`).set("Cookie", cookieGuruLain);
    expect(lain.status).toBe(403);
  });

  it("riwayat hanya memuat sesi milik guru sendiri; total = jumlah pasangan jadwal+tanggal", async () => {
    const res = await request(app).get("/api/guru/riwayat").query({ dari: "2026-11-01", sampai: "2026-11-30", limit: 5 }).set("Cookie", cookieBudi);
    const sesiDb = await prisma.absensiPelajaran.groupBy({
      by: ["idJadwal", "tanggal"],
      where: { jadwal: { idGuru: sesiBudi.idGuru }, tanggal: { gte: keTanggalDb("2026-11-01"), lte: keTanggalDb("2026-11-30") } },
    });
    expect(res.body.total).toBe(sesiDb.length);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });
});
