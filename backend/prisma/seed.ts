/**
 * Seed data SINTETIS (tidak ada data nyata). Idempoten: semua tabel dikosongkan lalu diisi ulang.
 *
 * - Data induk (guru, mapel, ruang, kelas, murid) dibaca dari prisma/data-sinkronisasi.json,
 *   sehingga Sinkronisasi atas file yang sama tidak menghasilkan perubahan.
 * - Jadwal: Senin–Jumat, 4 sesi × 2 jam pelajaran per rombel per hari (jam ke-1 s.d. 8).
 * - Absensi, keterlambatan, pengajuan izin, dan notifikasi dibuat untuk 3 minggu terakhir s.d. hari ini
 *   (relatif terhadap waktu seed dijalankan).
 *
 * Akun demo:
 *   admin            / Admin123!     ADMIN "Admin"
 *   guru.budi        / Guru123!      GURU, mapel Matematika, wali kelas 7A, piket Senin/Rabu/Jumat
 *   3171000000000001 / OrangTua123!  ORANG_TUA (login pakai NIK), 2 anak (7A & 8B)
 *   guru.nonaktif    / Guru123!      GURU berstatus NONAKTIF (uji login ditolak)
 *
 * Akun penguji (mode demo / kuesioner, PLAN.md Fase 15 butir 8):
 *   demo.piket       / Demo123!      GURU: mengajar 4 sesi tiap hari (Senin–Jumat), wali kelas, dan piket Senin–Jumat
 *   3171000000000999 / Demo123!      ORANG_TUA dengan 2 anak di kelas perwalian demo.piket
 *
 * Password bisa diganti lewat environment (wajib untuk server demo, karena password bawaan tertulis di repo):
 *   SEED_PASSWORD_AKUN  → semua akun biasa (admin, guru, orang tua)
 *   SEED_PASSWORD_DEMO  → kedua akun penguji di atas
 */
import { readFileSync } from "node:fs";
import { fakerID_ID as faker } from "@faker-js/faker";
import {
  type Hari,
  type HubunganWali,
  type JenisAktivitas,
  type JenisIzin,
  Prisma,
  PrismaClient,
  type StatusPelajaran,
} from "@prisma/client";
import bcrypt from "bcrypt";
import { NIK_ORANG_TUA_DEMO, USERNAME_ADMIN_DEMO, USERNAME_GURU_DEMO } from "../src/lib/akunPenguji.js";
import { DURASI_PEMBINAAN_MENIT, rentangJam } from "../src/lib/jamPelajaran.js";
import {
  hariDariTanggal,
  jamSekarang,
  keJamDb,
  keTanggalDb,
  keWaktuJakarta,
  tambahHari,
  tanggalHariIni,
} from "../src/lib/waktu.js";
import type { DataSinkronisasi } from "./buat-data-sinkronisasi.js";

const prisma = new PrismaClient();
faker.seed(2026);

const HARI_SEKOLAH: Hari[] = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"];
const SESI: [number, number][] = [
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
]; // pasangan jam ke-mulai/selesai
const JUMLAH_HARI_KALENDER = 21; // 3 minggu terakhir, termasuk hari ini
const PASSWORD_AKUN = process.env.SEED_PASSWORD_AKUN;
const PASSWORD = {
  admin: PASSWORD_AKUN || "Admin123!",
  guru: PASSWORD_AKUN || "Guru123!",
  orangTua: PASSWORD_AKUN || "OrangTua123!",
  demo: process.env.SEED_PASSWORD_DEMO || "Demo123!",
};

const data = JSON.parse(
  readFileSync(new URL("./data-sinkronisasi.json", import.meta.url), "utf8"),
) as DataSinkronisasi;

type Guru = Prisma.GuruGetPayload<object>;
type OrangTua = Prisma.OrangTuaGetPayload<object>;
type Murid = Prisma.MuridGetPayload<object>;

function tambahMenit(jam: string, menit: number): string {
  const [h, m] = jam.split(":").map(Number) as [number, number];
  const total = h * 60 + m + menit;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function slugNama(nama: string): string {
  return nama
    .split(",")[0]!
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(".");
}

function peluang(p: number): boolean {
  return faker.number.float({ min: 0, max: 1 }) < p;
}

async function kosongkanSemuaTabel() {
  const tabel = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tabel.length === 0) return;
  const daftar = tabel.map((t) => `"public"."${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${daftar} RESTART IDENTITY CASCADE`);
}

async function main() {
  const hariIni = tanggalHariIni();
  const jamKini = jamSekarang();
  // Tampilkan host database (tanpa user/password) agar jelas database mana yang dikosongkan.
  const hostDatabase = new URL(process.env.DATABASE_URL ?? "postgresql://tidak-diketahui").host;
  console.log(`Seed dimulai di ${hostDatabase} (hari ini ${hariIni} ${jamKini} WIB)…`);

  await kosongkanSemuaTabel();

  const [hashAdmin, hashGuru, hashOrangTua, hashDemo] = await Promise.all([
    bcrypt.hash(PASSWORD.admin, 10),
    bcrypt.hash(PASSWORD.guru, 10),
    bcrypt.hash(PASSWORD.orangTua, 10),
    bcrypt.hash(PASSWORD.demo, 10),
  ]);

  // ── Tahun ajaran ──
  // TODO(desain): mockup menulis "Semester Genap" untuk November; seed mengikuti kalender umum (Juli–Desember = Ganjil).
  await prisma.tahunAjaran.createMany({
    data: [
      { nama: "2026/2027", semester: "GANJIL", tanggalMulai: keTanggalDb("2026-07-13"), tanggalSelesai: keTanggalDb("2026-12-18"), aktif: true },
      { nama: "2026/2027", semester: "GENAP", tanggalMulai: keTanggalDb("2027-01-04"), tanggalSelesai: keTanggalDb("2027-06-18"), aktif: false },
    ],
  });

  // ── Admin ──
  const akunAdmin = await prisma.akun.create({
    data: {
      username: "admin",
      passwordHash: hashAdmin,
      role: "ADMIN",
      terakhirLogin: keWaktuJakarta(hariIni, "07:15"),
      admin: { create: { nama: "Admin" } },
    },
  });
  // Admin untuk penguji (password SEED_PASSWORD_DEMO); akun "admin" di atas tetap untuk tim pengembang.
  await prisma.akun.create({
    data: { username: USERNAME_ADMIN_DEMO, passwordHash: hashDemo, role: "ADMIN", admin: { create: { nama: "Admin Penguji" } } },
  });

  // ── Mapel & ruang ──
  await prisma.mataPelajaran.createMany({ data: data.mapel.map((m) => ({ kodeSumber: m.kode, namaMapel: m.nama })) });
  await prisma.ruang.createMany({
    data: data.ruang.map((r) => ({ kodeSumber: r.kode, namaRuang: r.nama, gedung: r.gedung })),
  });
  const mapel = await prisma.mataPelajaran.findMany({ orderBy: { id: "asc" } });
  const ruangDariKode = new Map((await prisma.ruang.findMany()).map((r) => [r.kodeSumber!, r]));

  // ── Guru (+ akun untuk sebagian) ──
  // Indeks 0 = Budi (guru.budi), 1–10 akun aktif, 11 = akun nonaktif, sisanya tanpa akun.
  const guru: Guru[] = [];
  const usernameTerpakai = new Set<string>(["admin", "guru.budi", "guru.nonaktif"]);
  for (const [i, g] of data.guru.entries()) {
    const punyaAkun = i <= 11;
    let username = i === 0 ? "guru.budi" : i === 11 ? "guru.nonaktif" : slugNama(g.nama);
    if (i !== 0 && i !== 11) {
      const dasar = username;
      for (let n = 2; usernameTerpakai.has(username); n++) username = `${dasar}${n}`;
      usernameTerpakai.add(username);
    }
    guru.push(
      await prisma.guru.create({
        data: {
          kodeSumber: g.kode,
          nip: g.nip,
          nama: g.nama,
          email: g.email,
          akun: punyaAkun
            ? {
                create: {
                  username,
                  passwordHash: hashGuru,
                  role: "GURU",
                  status: i === 11 ? "NONAKTIF" : "AKTIF",
                  terakhirLogin:
                    i <= 6 ? keWaktuJakarta(tambahHari(hariIni, -(i % 3)), tambahMenit("06:40", i * 4)) : null,
                },
              }
            : undefined,
        },
      }),
    );
  }
  const guruDariKode = new Map(guru.map((g) => [g.kodeSumber!, g]));
  // Guru per mapel (indeks mapel → daftar guru), urut sesuai data sumber.
  const guruPerMapel = new Map<string, Guru[]>();
  for (const g of data.guru) guruPerMapel.set(g.mapel, [...(guruPerMapel.get(g.mapel) ?? []), guruDariKode.get(g.kode)!]);

  // ── Jadwal piket: 2 guru per hari + Budi (Senin, Rabu, Jumat) ──
  const piket: { idGuru: number; hari: Hari }[] = [];
  HARI_SEKOLAH.forEach((hari, d) => {
    piket.push({ idGuru: guru[1 + d]!.id, hari }, { idGuru: guru[6 + d]!.id, hari });
  });
  for (const hari of ["SENIN", "RABU", "JUMAT"] as Hari[]) piket.push({ idGuru: guru[0]!.id, hari });
  await prisma.jadwalPiket.createMany({ data: piket });
  const piketPerHari = new Map<Hari, number[]>();
  for (const p of piket) piketPerHari.set(p.hari, [...(piketPerHari.get(p.hari) ?? []), p.idGuru]);

  // ── Kelas + wali kelas ──
  for (const k of data.kelas) {
    await prisma.kelas.create({
      data: { namaKelas: k.nama, tingkat: k.tingkat, idWaliKelas: guruDariKode.get(k.waliKelas)?.id ?? null },
    });
  }
  const kelas = await prisma.kelas.findMany({ orderBy: [{ tingkat: "asc" }, { namaKelas: "asc" }] });
  const idKelasDariNama = new Map(kelas.map((k) => [k.namaKelas, k.id]));
  const ruangKelas = new Map(data.kelas.map((k) => [idKelasDariNama.get(k.nama)!, ruangDariKode.get(k.ruang)!.id]));

  // ── Murid: 330 aktif dari sumber + 6 nonaktif (pindahan, tidak ada lagi di sumber) ──
  await prisma.murid.createMany({
    data: data.murid.map((m) => ({
      nis: m.nis,
      nama: m.nama,
      jenisKelamin: m.jenisKelamin,
      idKelas: idKelasDariNama.get(m.kelas)!,
    })),
  });
  await prisma.murid.createMany({
    data: Array.from({ length: 6 }, (_, i) => {
      const jenisKelamin = i % 2 === 0 ? ("LAKI_LAKI" as const) : ("PEREMPUAN" as const);
      return {
        nis: String(202590001 + i),
        nama: `${faker.person.firstName(jenisKelamin === "LAKI_LAKI" ? "male" : "female")} ${faker.person.lastName()}`,
        jenisKelamin,
        idKelas: kelas[(i * 5) % kelas.length]!.id,
        aktif: false,
      };
    }),
  });
  const muridAktif = await prisma.murid.findMany({ where: { aktif: true }, orderBy: { id: "asc" } });
  const muridPerKelas = new Map<number, Murid[]>();
  for (const m of muridAktif) muridPerKelas.set(m.idKelas, [...(muridPerKelas.get(m.idKelas) ?? []), m]);
  const kelasDariId = new Map(kelas.map((k) => [k.id, k]));

  // ── Orang tua (25), NIK dummy 3171000000000001…, sebagian punya akun ──
  // Demo (#1) punya 2 anak di tingkat berbeda; setiap orang tua ke-5 juga punya 2 anak.
  const anakTerpakai = new Set<number>();
  const ambilAnak = (indeks: number) => {
    let i = indeks % muridAktif.length;
    while (anakTerpakai.has(muridAktif[i]!.id)) i = (i + 1) % muridAktif.length;
    anakTerpakai.add(muridAktif[i]!.id);
    return muridAktif[i]!;
  };
  const orangTua: OrangTua[] = [];
  const anakDariOrtu = new Map<number, Murid[]>();
  for (let i = 0; i < 25; i++) {
    const hubungan: HubunganWali = i % 7 === 6 ? "WALI" : i % 2 === 0 ? "IBU" : "AYAH";
    const kelamin = hubungan === "IBU" ? "female" : "male";
    const depan = faker.person.firstName(kelamin);
    const belakang = faker.person.lastName(kelamin);
    const jumlahAnak = i === 0 || i % 5 === 4 ? 2 : 1;
    const anak = Array.from({ length: jumlahAnak }, (_, a) => ambilAnak(i * 13 + a * 131));
    const ortu = await prisma.orangTua.create({
      data: {
        nik: `3171${String(i + 1).padStart(12, "0")}`,
        nama: `${depan} ${belakang}`,
        email: i % 4 === 3 ? null : `${slugNama(`${depan} ${belakang}`)}.${i + 1}@contoh.test`,
        noHp: i % 8 === 7 ? null : `08${faker.string.numeric(10)}`,
        anak: { create: anak.map((m) => ({ idMurid: m.id, hubungan })) },
        akun:
          i < 13
            ? {
                create: {
                  passwordHash: hashOrangTua,
                  role: "ORANG_TUA",
                  status: i === 12 ? "NONAKTIF" : "AKTIF",
                  terakhirLogin: i < 5 ? keWaktuJakarta(tambahHari(hariIni, -1), tambahMenit("19:00", i * 7)) : null,
                },
              }
            : undefined,
      },
    });
    orangTua.push(ortu);
    anakDariOrtu.set(ortu.id, anak);
  }
  // ── Akun penguji (mode demo) ──
  // Guru tanpa akun yang menjadi wali kelas → diberi akun demo.piket + piket Senin–Jumat, sehingga satu akun
  // bisa mencoba portal Guru Ampu, Guru Piket, dan Verifikasi Izin. Orang tua demo punya 2 anak di kelas itu
  // (murid yang belum punya orang tua), agar alur izin orang tua → wali kelas bisa dicoba berpasangan.
  const kelasDemo = kelas.find((k) => {
    const indeksWali = guru.findIndex((g) => g.id === k.idWaliKelas);
    return indeksWali > 11; // indeks 0–11 sudah punya akun
  })!;
  const guruDemo = guru.find((g) => g.id === kelasDemo.idWaliKelas)!;
  await prisma.akun.create({
    data: { username: USERNAME_GURU_DEMO, passwordHash: hashDemo, role: "GURU", guru: { connect: { id: guruDemo.id } } },
  });
  await prisma.jadwalPiket.createMany({ data: HARI_SEKOLAH.map((hari) => ({ idGuru: guruDemo.id, hari })) });

  const sudahPunyaOrtu = new Set([...anakDariOrtu.values()].flat().map((m) => m.id));
  const anakDemo = muridAktif.filter((m) => m.idKelas === kelasDemo.id && !sudahPunyaOrtu.has(m.id)).slice(0, 2);
  const ortuDemo = await prisma.orangTua.create({
    data: {
      nik: NIK_ORANG_TUA_DEMO,
      nama: "Orang Tua Penguji",
      anak: { create: anakDemo.map((m) => ({ idMurid: m.id, hubungan: "WALI" as const })) },
      akun: { create: { passwordHash: hashDemo, role: "ORANG_TUA" } },
    },
  });
  orangTua.push(ortuDemo);
  anakDariOrtu.set(ortuDemo.id, anakDemo);

  const ortuDariMurid = new Map<number, OrangTua>();
  for (const o of orangTua) for (const m of anakDariOrtu.get(o.id)!) ortuDariMurid.set(m.id, o);

  // ── Jadwal (Senin–Jumat, 4 sesi × 2 JP per rombel) ──
  // Mapel rombel k pada sesi s hari d = (k + s + d) mod 10 → dalam satu sesi tiap mapel muncul ≤ 3 kali,
  // dan guru dipilih bergiliran dari 4 guru pengampu mapel itu, sehingga tidak ada guru bentrok.
  // Ruang = ruang rombel; Informatika memakai Lab Komputer bila belum dipakai pada sesi itu.
  const labKomputer = ruangDariKode.get("R-LABKOM")!.id;
  const jadwalData: Prisma.JadwalCreateManyInput[] = [];
  HARI_SEKOLAH.forEach((hari, d) => {
    SESI.forEach(([jamKeMulai, jamKeSelesai], s) => {
      const { mulai, selesai } = rentangJam(jamKeMulai, jamKeSelesai);
      let labDipakai = false;
      kelas.forEach((k, ki) => {
        const m = data.mapel[(ki + s + d) % data.mapel.length]!;
        const pengampu = guruPerMapel.get(m.kode)!;
        const urutan = Math.floor(ki / data.mapel.length); // 0..2
        const pakaiLab = m.nama === "Informatika" && !labDipakai;
        if (pakaiLab) labDipakai = true;
        jadwalData.push({
          idKelas: k.id,
          idGuru: pengampu[(urutan + d) % pengampu.length]!.id,
          idMapel: mapel.find((x) => x.kodeSumber === m.kode)!.id,
          idRuang: pakaiLab ? labKomputer : ruangKelas.get(k.id)!,
          hari,
          jamKeMulai,
          jamKeSelesai,
          jamMulai: keJamDb(mulai),
          jamSelesai: keJamDb(selesai),
        });
      });
    });
  });
  berikanSesiKeGuruDemo(jadwalData, guruDemo, kelasDemo.id, guru.slice(0, 12));
  await prisma.jadwal.createMany({ data: jadwalData });
  const jadwal = await prisma.jadwal.findMany({ include: { mapel: true } });
  const jadwalPerHariKelas = new Map<string, typeof jadwal>();
  for (const j of jadwal) {
    const kunci = `${j.hari}-${j.idKelas}`;
    jadwalPerHariKelas.set(kunci, [...(jadwalPerHariKelas.get(kunci) ?? []), j]);
  }

  // ── Pengajuan izin ──
  // Demo orang tua: 1 menunggu (besok), 1 disetujui (izin keluarga), 1 disetujui (dispensasi).
  // Ditambah beberapa pengajuan menunggu dari orang tua lain agar wali kelas punya antrean verifikasi.
  const tanggalSekolah: string[] = [];
  for (let mundur = JUMLAH_HARI_KALENDER - 1; mundur >= 0; mundur--) {
    const t = tambahHari(hariIni, -mundur);
    if (hariDariTanggal(t) && hariDariTanggal(t) !== "SABTU") tanggalSekolah.push(t);
  }
  const akunWali = async (idMurid: number) => {
    const k = kelasDariId.get(muridAktif.find((m) => m.id === idMurid)!.idKelas)!;
    const wali = guru.find((g) => g.id === k.idWaliKelas);
    return wali?.idAkun ?? akunAdmin.id;
  };
  const demo = orangTua[0]!;
  const [anakDemo1, anakDemo2] = anakDariOrtu.get(demo.id)! as [Murid, Murid];
  const izinDisetujui = new Map<string, StatusPelajaran>(); // `${idMurid}-${tanggal}` → IZIN/SAKIT
  const pengajuan: {
    ortu: OrangTua;
    murid: Murid;
    jenis: JenisIzin;
    mulai: string;
    selesai: string;
    alasan: string;
    disetujui: boolean | null;
  }[] = [
    { ortu: demo, murid: anakDemo1, jenis: "SAKIT", mulai: tambahHari(hariIni, 1), selesai: tambahHari(hariIni, 1), alasan: "Demam dan batuk sejak semalam, disarankan beristirahat di rumah.", disetujui: null },
    { ortu: demo, murid: anakDemo1, jenis: "IZIN_KELUARGA", mulai: tanggalSekolah[tanggalSekolah.length - 4]!, selesai: tanggalSekolah[tanggalSekolah.length - 4]!, alasan: "Menghadiri acara pernikahan keluarga di luar kota.", disetujui: true },
    { ortu: demo, murid: anakDemo2, jenis: "DISPENSASI", mulai: tanggalSekolah[2]!, selesai: tanggalSekolah[2]!, alasan: "Mewakili sekolah dalam lomba sains tingkat kota.", disetujui: true },
    ...[3, 5, 8].map((o) => ({
      ortu: orangTua[o]!,
      murid: anakDariOrtu.get(orangTua[o]!.id)![0]!,
      jenis: "SAKIT" as JenisIzin,
      mulai: hariIni,
      selesai: tambahHari(hariIni, 1),
      alasan: "Sakit perut dan perlu kontrol ke dokter.",
      disetujui: null,
    })),
  ];
  for (const p of pengajuan) {
    const idVerifikator = p.disetujui === null ? null : await akunWali(p.murid.id);
    await prisma.pengajuanIzin.create({
      data: {
        idOrangTua: p.ortu.id,
        idMurid: p.murid.id,
        jenis: p.jenis,
        tanggalMulai: keTanggalDb(p.mulai),
        tanggalSelesai: keTanggalDb(p.selesai),
        alasan: p.alasan,
        status: p.disetujui === null ? "MENUNGGU" : "DISETUJUI",
        idVerifikator,
        diverifikasiPada: p.disetujui === null ? null : keWaktuJakarta(tambahHari(p.mulai, -1), "15:00"),
        diajukanPada: keWaktuJakarta(tambahHari(p.mulai, -1), "06:30"),
      },
    });
    if (p.disetujui) {
      for (let t = p.mulai; t <= p.selesai; t = tambahHari(t, 1)) {
        izinDisetujui.set(`${p.murid.id}-${t}`, p.jenis === "SAKIT" ? "SAKIT" : "IZIN");
      }
    }
  }

  // ── Absensi pelajaran & keterlambatan ──
  const absensiPelajaran: Prisma.AbsensiPelajaranCreateManyInput[] = [];
  const absensiHarian: Prisma.AbsensiHarianCreateManyInput[] = [];
  const notifikasi: Prisma.NotifikasiCreateManyInput[] = [];
  const CATATAN = ["Telat bangun.", "Terjebak macet di Jl. RS Fatmawati.", "Mengantar adik ke sekolah.", null, null];

  for (const tanggal of tanggalSekolah) {
    const hari = hariDariTanggal(tanggal)!;
    const adalahHariIni = tanggal === hariIni;
    const sudahLewatBatasMasuk = !adalahHariIni || jamKini >= "07:00";

    for (const k of kelas) {
      const sesiHariIni = (jadwalPerHariKelas.get(`${hari}-${k.id}`) ?? [])
        .map((j) => ({ j, mulai: j.jamMulai.toISOString().slice(11, 16) }))
        .filter(({ mulai }) => !adalahHariIni || mulai <= jamKini); // sesi yang belum dimulai belum diabsen

      for (const m of muridPerKelas.get(k.id) ?? []) {
        const ortu = ortuDariMurid.get(m.id);
        const r = faker.number.float({ min: 0, max: 1 });
        const statusHari: StatusPelajaran =
          izinDisetujui.get(`${m.id}-${tanggal}`) ??
          (r < 0.015 ? "ALFA" : r < 0.035 ? "SAKIT" : r < 0.055 ? "IZIN" : "HADIR");

        // Terlambat di gerbang (hanya murid yang hadir).
        let jamTiba: string | null = null;
        if (statusHari === "HADIR" && sudahLewatBatasMasuk && peluang(0.035)) {
          jamTiba = `07:${String(faker.number.int({ min: 2, max: 24 })).padStart(2, "0")}`;
          const mulaiPembinaan = keWaktuJakarta(tanggal, jamTiba);
          const manual = peluang(0.2);
          absensiHarian.push({
            idMurid: m.id,
            idGuruPiket: faker.helpers.arrayElement(piketPerHari.get(hari)!),
            tanggal: keTanggalDb(tanggal),
            jamDatang: keJamDb(jamTiba),
            pembinaanMulai: mulaiPembinaan,
            pembinaanDiselesaikanPada: manual
              ? new Date(mulaiPembinaan.getTime() + faker.number.int({ min: 12, max: DURASI_PEMBINAAN_MENIT - 1 }) * 60_000)
              : null,
            catatan: faker.helpers.arrayElement(CATATAN),
            dibuatPada: mulaiPembinaan,
          });
          if (ortu?.idAkun) {
            notifikasi.push({
              idAkun: ortu.idAkun,
              idMurid: m.id,
              jenis: "TERLAMBAT",
              judul: `${m.nama} tiba terlambat`,
              pesan: `Tercatat tiba di gerbang pukul ${jamTiba} WIB dan mengikuti pembinaan baca buku di perpustakaan (${DURASI_PEMBINAAN_MENIT} menit).`,
              tautan: "/orang-tua/kehadiran",
              waktu: mulaiPembinaan,
              sudahDibaca: tanggal < tambahHari(hariIni, -2),
            });
          }
        }

        let sudahNotifAlfa = false;
        for (const { j, mulai } of sesiHariIni) {
          const bolos = statusHari === "HADIR" && peluang(0.008);
          const status: StatusPelajaran = bolos ? "ALFA" : statusHari;
          absensiPelajaran.push({
            idMurid: m.id,
            idJadwal: j.id,
            tanggal: keTanggalDb(tanggal),
            status,
            idGuruPencatat: j.idGuru,
            waktuSubmit: keWaktuJakarta(tanggal, tambahMenit(mulai, faker.number.int({ min: 3, max: 15 }))),
          });
          if (status === "ALFA" && ortu?.idAkun && !sudahNotifAlfa) {
            sudahNotifAlfa = true;
            notifikasi.push({
              idAkun: ortu.idAkun,
              idMurid: m.id,
              jenis: "ALFA",
              judul: `${m.nama} tidak hadir tanpa keterangan`,
              pesan: `Tercatat Alfa pada jam pelajaran ${j.mapel.namaMapel} (jam ke-${j.jamKeMulai}–${j.jamKeSelesai}).`,
              tautan: "/orang-tua/riwayat",
              waktu: keWaktuJakarta(tanggal, tambahMenit(mulai, 15)),
              sudahDibaca: tanggal < tambahHari(hariIni, -2),
            });
          }
        }
      }
    }
  }
  for (let i = 0; i < absensiPelajaran.length; i += 5000) {
    await prisma.absensiPelajaran.createMany({ data: absensiPelajaran.slice(i, i + 5000) });
  }
  await prisma.absensiHarian.createMany({ data: absensiHarian });

  // ── Notifikasi pengajuan izin ──
  for (const p of await prisma.pengajuanIzin.findMany({ include: { murid: { include: { kelas: true } } } })) {
    if (p.status === "MENUNGGU") {
      const idWali = await akunWali(p.idMurid);
      notifikasi.push({
        idAkun: idWali,
        idMurid: p.idMurid,
        jenis: "PENGAJUAN_IZIN_BARU",
        judul: `Pengajuan izin baru — ${p.murid.nama} (${p.murid.kelas.namaKelas})`,
        pesan: p.alasan,
        tautan: "/guru/verifikasi-izin",
        waktu: p.diajukanPada,
        sudahDibaca: false,
      });
    } else {
      const ortu = orangTua.find((o) => o.id === p.idOrangTua)!;
      if (ortu.idAkun) {
        notifikasi.push({
          idAkun: ortu.idAkun,
          idMurid: p.idMurid,
          jenis: "IZIN_DISETUJUI",
          judul: `Pengajuan izin ${p.murid.nama} disetujui`,
          pesan: "Pengajuan telah diverifikasi wali kelas.",
          tautan: "/orang-tua/izin",
          waktu: p.diverifikasiPada ?? p.diajukanPada,
          sudahDibaca: true,
        });
      }
    }
  }
  await prisma.notifikasi.createMany({ data: notifikasi });

  // ── Log sinkronisasi & aktivitas ──
  const tanggalSync = jamKini >= "07:00" ? hariIni : tambahHari(hariIni, -1);
  await prisma.logSinkronisasi.create({
    data: {
      sumber: "mock",
      status: "SUKSES",
      waktuMulai: keWaktuJakarta(tanggalSync, "07:00"),
      waktuSelesai: keWaktuJakarta(tanggalSync, "07:01"),
      jumlahDitambah: 0,
      jumlahDiperbarui: data.murid.length,
      jumlahDinonaktifkan: 0,
      pesan: "Data berhasil diperbaharui!",
    },
  });

  const budi = guru[0]!;
  const aktivitas: { idAkun: number; jenis: JenisAktivitas; deskripsi: string; entitas?: string; idEntitas?: number; hariLalu: number; jam: string }[] = [
    { idAkun: akunAdmin.id, jenis: "SINKRONISASI", deskripsi: "Sinkronisasi data dari website sekolah", hariLalu: 2, jam: "07:00" },
    { idAkun: akunAdmin.id, jenis: "BUAT_AKUN", deskripsi: `Pembuatan akun guru ${budi.nama}`, entitas: "akun", idEntitas: budi.idAkun!, hariLalu: 2, jam: "09:12" },
    { idAkun: akunAdmin.id, jenis: "KELOLA_ORANG_TUA", deskripsi: `Penambahan data orang tua ${demo.nama}`, entitas: "orang_tua", idEntitas: demo.id, hariLalu: 1, jam: "10:05" },
    { idAkun: akunAdmin.id, jenis: "PEMETAAN_ORANG_TUA", deskripsi: `Pemetaan orang tua ${demo.nama} ke 2 murid`, entitas: "orang_tua", idEntitas: demo.id, hariLalu: 1, jam: "10:07" },
    { idAkun: akunAdmin.id, jenis: "BUAT_AKUN", deskripsi: `Pembuatan akun orang tua ${demo.nama}`, entitas: "akun", idEntitas: demo.idAkun!, hariLalu: 1, jam: "10:09" },
    { idAkun: akunAdmin.id, jenis: "RESET_PASSWORD", deskripsi: `Reset password akun guru ${guru[3]!.nama}`, entitas: "akun", idEntitas: guru[3]!.idAkun!, hariLalu: 1, jam: "13:40" },
    { idAkun: demo.idAkun!, jenis: "AJUKAN_IZIN", deskripsi: `Pengajuan izin sakit untuk ${anakDemo1.nama}`, entitas: "pengajuan_izin", hariLalu: 0, jam: "06:30" },
    { idAkun: akunAdmin.id, jenis: "UBAH_AKUN", deskripsi: `Penonaktifan akun guru ${guru[11]!.nama}`, entitas: "akun", idEntitas: guru[11]!.idAkun!, hariLalu: 0, jam: "06:50" },
    { idAkun: akunAdmin.id, jenis: "LOGIN", deskripsi: "Login admin Admin", entitas: "akun", idEntitas: akunAdmin.id, hariLalu: 0, jam: "07:15" },
  ];
  await prisma.logAktivitas.createMany({
    data: aktivitas.map((a) => ({
      idAkun: a.idAkun,
      jenis: a.jenis,
      deskripsi: a.deskripsi,
      entitas: a.entitas ?? null,
      idEntitas: a.idEntitas ?? null,
      waktu: keWaktuJakarta(tambahHari(hariIni, -a.hariLalu), a.jam),
    })),
  });

  // ── Ringkasan ──
  const hitung = await Promise.all([
    prisma.akun.count(),
    prisma.guru.count(),
    prisma.kelas.count(),
    prisma.murid.count(),
    prisma.orangTua.count(),
    prisma.orangTuaMurid.count(),
    prisma.jadwal.count(),
    prisma.absensiPelajaran.count(),
    prisma.absensiHarian.count(),
    prisma.pengajuanIzin.count(),
    prisma.notifikasi.count(),
  ]);
  const [akun, jmlGuru, jmlKelas, jmlMurid, ortu, relasi, jmlJadwal, ap, ah, izin, notif] = hitung;
  console.log(
    [
      "Seed selesai:",
      `  akun ${akun}, guru ${jmlGuru}, kelas ${jmlKelas}, murid ${jmlMurid} (6 nonaktif)`,
      `  orang tua ${ortu} (relasi anak ${relasi}), jadwal ${jmlJadwal}`,
      `  absensi pelajaran ${ap}, keterlambatan ${ah}, pengajuan izin ${izin}, notifikasi ${notif}`,
    ].join("\n"),
  );
}

/**
 * Akun penguji harus punya sesi di setiap slot (4 sesi × Senin–Jumat) dengan kelas sebanyak mungkin berbeda,
 * agar kapan pun penguji login selalu ada jadwal dan banyak kelas yang bisa dicoba. Caranya hanya menukar
 * GURU pada sesi mapel yang sama di slot yang sama (kelas, mapel, ruang, dan jam tidak berubah), jadi tidak
 * ada guru yang bentrok. Sesi guru yang punya akun (guru.budi dkk.) tidak disentuh.
 */
function berikanSesiKeGuruDemo(
  jadwalData: Prisma.JadwalCreateManyInput[],
  guruDemo: Guru,
  idKelasPerwalian: number,
  guruBerakun: Guru[],
) {
  const idMapelDemo = jadwalData.find((j) => j.idGuru === guruDemo.id)!.idMapel;
  const idGuruBerakun = new Set(guruBerakun.map((g) => g.id));
  const kelasDiajar = new Set<number>();

  for (const hari of HARI_SEKOLAH) {
    for (const [jamKeMulai] of SESI) {
      const diSlotIni = jadwalData.filter((j) => j.hari === hari && j.jamKeMulai === jamKeMulai);
      const sesiLama = diSlotIni.find((j) => j.idGuru === guruDemo.id);

      // Sesi asli yang kelasnya belum diajar dipertahankan apa adanya.
      if (sesiLama && !kelasDiajar.has(sesiLama.idKelas)) {
        kelasDiajar.add(sesiLama.idKelas);
        continue;
      }

      const kandidat = diSlotIni.filter(
        (j) => j.idMapel === idMapelDemo && j.idGuru !== guruDemo.id && !idGuruBerakun.has(j.idGuru),
      );
      const kelasBaru =
        kandidat.find((j) => j.idKelas === idKelasPerwalian && !kelasDiajar.has(j.idKelas)) ??
        kandidat.find((j) => !kelasDiajar.has(j.idKelas));

      if (sesiLama) {
        // Kelas sesi asli sudah diajar di slot lain: tukar guru dengan sesi di kelas baru bila ada.
        if (kelasBaru) {
          sesiLama.idGuru = kelasBaru.idGuru;
          kelasBaru.idGuru = guruDemo.id;
          kelasDiajar.add(kelasBaru.idKelas);
        }
        continue;
      }

      // Slot kosong: ambil alih satu sesi mapel yang sama (kelas baru bila ada, bila tidak kelas mana pun).
      const diambil = kelasBaru ?? kandidat[0];
      if (!diambil) continue;
      diambil.idGuru = guruDemo.id;
      kelasDiajar.add(diambil.idKelas);
    }
  }
}

main()
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
