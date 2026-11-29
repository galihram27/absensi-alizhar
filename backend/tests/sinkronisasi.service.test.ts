import { describe, expect, it } from "vitest";
import { susunRencanaMurid, validasiDataSumber } from "../src/modules/admin/sinkronisasi/sinkronisasi.service.js";

function dataContoh() {
  return {
    mapel: [{ kode: "MP01", nama: "Matematika" }],
    ruang: [{ kode: "R-7A", nama: "Ruang 7A", gedung: "Gedung A" }],
    guru: [{ kode: "G001", nama: "Budi Santoso, S.Pd.", nip: "1", email: null }],
    kelas: [{ nama: "7A", tingkat: 7, waliKelas: "G001" }],
    murid: [
      { nis: "1001", nama: "Ani", kelas: "7A", jenisKelamin: "PEREMPUAN" as const },
      { nis: "1002", nama: "Budi", kelas: "7A", jenisKelamin: "LAKI_LAKI" as const },
    ],
  };
}

describe("validasiDataSumber", () => {
  it("data lengkap lolos", () => {
    expect(validasiDataSumber(dataContoh()).murid).toHaveLength(2);
  });

  it("murid tanpa nama → 422 dengan lokasi yang jelas", () => {
    const data = dataContoh();
    data.murid[1]!.nama = "";
    expect(() => validasiDataSumber(data)).toThrow(/murid\.1\.nama/);
  });

  it("NIS ganda, kelas tak terdaftar, atau wali kelas tak dikenal → ditolak", () => {
    const ganda = dataContoh();
    ganda.murid[1]!.nis = "1001";
    expect(() => validasiDataSumber(ganda)).toThrow(/NIS 1001 muncul lebih dari sekali/);

    const kelasSalah = dataContoh();
    kelasSalah.murid[0]!.kelas = "7Z";
    expect(() => validasiDataSumber(kelasSalah)).toThrow(/kelas "7Z"/);

    const waliSalah = dataContoh();
    waliSalah.kelas[0]!.waliKelas = "G999";
    expect(() => validasiDataSumber(waliSalah)).toThrow(/G999/);
  });
});

describe("susunRencanaMurid", () => {
  const sumber = dataContoh().murid;

  it("data sama persis → tidak ada perubahan", () => {
    const saatIni = sumber.map((m) => ({ ...m, aktif: true, kelas: { namaKelas: m.kelas } }));
    expect(susunRencanaMurid(sumber, saatIni)).toEqual({ buat: [], ubah: [], nonaktifkanNis: [] });
  });

  it("murid baru dibuat, yang berubah diubah, yang hilang dinonaktifkan", () => {
    const saatIni = [
      { nis: "1002", nama: "Budi Lama", jenisKelamin: "LAKI_LAKI", aktif: true, kelas: { namaKelas: "7A" } },
      { nis: "0999", nama: "Pindahan", jenisKelamin: null, aktif: true, kelas: { namaKelas: "7A" } },
      { nis: "0998", nama: "Sudah Nonaktif", jenisKelamin: null, aktif: false, kelas: { namaKelas: "7A" } },
    ];
    const rencana = susunRencanaMurid(sumber, saatIni);
    expect(rencana.buat.map((m) => m.nis)).toEqual(["1001"]);
    expect(rencana.ubah.map((m) => m.nis)).toEqual(["1002"]);
    expect(rencana.nonaktifkanNis).toEqual(["0999"]); // yang sudah nonaktif tidak dihitung lagi
  });

  it("murid nonaktif yang muncul lagi di sumber → diaktifkan kembali (masuk 'ubah')", () => {
    const saatIni = sumber.map((m) => ({ ...m, aktif: m.nis !== "1001", kelas: { namaKelas: m.kelas } }));
    expect(susunRencanaMurid(sumber, saatIni).ubah.map((m) => m.nis)).toEqual(["1001"]);
  });
});
