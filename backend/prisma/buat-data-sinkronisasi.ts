/**
 * Membuat prisma/data-sinkronisasi.json — data DUMMY yang meniru data induk dari website sekolah
 * (guru, mapel, ruang, kelas + wali kelas, murid). Semua nama sintetis (faker, seed tetap).
 *
 * File JSON hasilnya di-commit, dipakai oleh seed.ts dan nanti oleh fitur Sinkronisasi.
 * Jalankan ulang hanya jika ingin mengganti data dummy:  npm run db:data-sinkronisasi
 */
import { writeFileSync } from "node:fs";
import { fakerID_ID as faker } from "@faker-js/faker";

faker.seed(2026);

export type DataSinkronisasi = {
  sumber: string;
  diambilPada: string;
  mapel: { kode: string; nama: string }[];
  ruang: { kode: string; nama: string; gedung: string }[];
  /** Guru ke-i mengampu mapel ke-(i mod jumlah mapel). */
  guru: { kode: string; nip: string; nama: string; email: string; mapel: string }[];
  kelas: { nama: string; tingkat: number; waliKelas: string; ruang: string }[];
  murid: { nis: string; nama: string; jenisKelamin: "LAKI_LAKI" | "PEREMPUAN"; kelas: string }[];
};

const JUMLAH_GURU = 40;
const JUMLAH_MURID = 330;
const ROMBEL = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
const GELAR = ["S.Pd.", "S.Pd.", "S.Pd.", "M.Pd.", "S.Si.", "S.Kom.", "S.Ag.", "M.Ag.", "S.Pd.I"];
const GEDUNG: Record<number, string> = {
  7: "Gedung Abu Bakar",
  8: "Gedung Umar bin Khattab",
  9: "Gedung Utsman bin Affan",
};

// Nama mapel mengikuti yang tampil di mockup Guru Ampu & Orang Tua.
const MAPEL = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "IPA Terpadu",
  "IPS",
  "Pendidikan Agama Islam",
  "Al-Qur'an Hadits",
  "Fiqih Ibadah",
  "Pendidikan Pancasila",
  "Informatika",
];

function slug(teks: string): string {
  return teks
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join(".");
}

/** NIP 18 digit: tgl lahir (8) + TMT CPNS yyyymm (6) + jenis kelamin (1) + urut (3). */
function buatNip(urut: number, kelamin: "male" | "female"): string {
  const lahir = faker.date.between({ from: "1972-01-01", to: "1995-12-31" });
  const tglLahir = lahir.toISOString().slice(0, 10).replaceAll("-", "");
  const tahunTmt = lahir.getUTCFullYear() + faker.number.int({ min: 23, max: 30 });
  const tmt = `${Math.min(tahunTmt, 2024)}${String(faker.number.int({ min: 1, max: 12 })).padStart(2, "0")}`;
  return `${tglLahir}${tmt}${kelamin === "male" ? 1 : 2}${String(urut).padStart(3, "0")}`;
}

const mapel = MAPEL.map((nama, i) => ({ kode: `MP${String(i + 1).padStart(2, "0")}`, nama }));

// Satu ruang per rombel ("Ruang 8B") + ruang khusus.
const ruang = [
  ...[7, 8, 9].flatMap((tingkat) =>
    ROMBEL.map((huruf) => ({ kode: `R-${tingkat}${huruf}`, nama: `Ruang ${tingkat}${huruf}`, gedung: GEDUNG[tingkat]! })),
  ),
  { kode: "R-LABKOM", nama: "Lab Komputer", gedung: "Gedung Ali bin Abi Thalib" },
  { kode: "R-LABIPA", nama: "Lab IPA", gedung: "Gedung Ali bin Abi Thalib" },
  { kode: "R-PERPUS", nama: "Perpustakaan", gedung: "Gedung Ali bin Abi Thalib" },
];

// Guru pertama = guru demo "Budi Santoso" (akun guru.budi dibuat di seed).
const emailTerpakai = new Set<string>();
const guru = Array.from({ length: JUMLAH_GURU }, (_, i) => {
  const kelamin = i === 0 ? ("male" as const) : faker.helpers.arrayElement(["male", "female"] as const);
  const namaDasar =
    i === 0 ? "Budi Santoso" : `${faker.person.firstName(kelamin)} ${faker.person.lastName(kelamin)}`;
  let email = `${slug(namaDasar)}@alizhar.test`;
  for (let n = 2; emailTerpakai.has(email); n++) email = `${slug(namaDasar)}${n}@alizhar.test`;
  emailTerpakai.add(email);
  return {
    kode: `G${String(i + 1).padStart(3, "0")}`,
    nip: buatNip(i + 1, kelamin),
    nama: `${namaDasar}, ${i === 0 ? "S.Pd." : faker.helpers.arrayElement(GELAR)}`,
    email,
    mapel: mapel[i % mapel.length]!.kode,
  };
});

// 27 rombel; wali kelas = guru ke-1..27.
const kelas = [7, 8, 9].flatMap((tingkat, t) =>
  ROMBEL.map((huruf, r) => ({
    nama: `${tingkat}${huruf}`,
    tingkat,
    waliKelas: guru[t * ROMBEL.length + r]!.kode,
    ruang: `R-${tingkat}${huruf}`,
  })),
);

// 330 murid dibagi rata ke 27 rombel (12–13 per rombel). NIS 9 digit seperti mockup (2026xxxxx).
const murid = Array.from({ length: JUMLAH_MURID }, (_, i) => {
  const jenisKelamin = faker.helpers.arrayElement(["LAKI_LAKI", "PEREMPUAN"] as const);
  const kelamin = jenisKelamin === "LAKI_LAKI" ? "male" : "female";
  return {
    nis: String(202600001 + i),
    nama: `${faker.person.firstName(kelamin)} ${faker.person.lastName(kelamin)}`,
    jenisKelamin,
    kelas: kelas[i % kelas.length]!.nama,
  };
}).sort((a, b) => a.kelas.localeCompare(b.kelas) || a.nis.localeCompare(b.nis));

const data: DataSinkronisasi = {
  sumber: "mock-website-sekolah",
  diambilPada: "2026-11-16T07:00:00+07:00",
  mapel,
  ruang,
  guru,
  kelas,
  murid,
};

const tujuan = new URL("./data-sinkronisasi.json", import.meta.url);
writeFileSync(tujuan, JSON.stringify(data, null, 2) + "\n");
console.log(
  `data-sinkronisasi.json dibuat: ${guru.length} guru, ${kelas.length} kelas, ${murid.length} murid, ${mapel.length} mapel, ${ruang.length} ruang.`,
);
