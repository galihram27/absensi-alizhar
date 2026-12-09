import { AppError } from "../../../lib/AppError.js";
import { pastikanBukanAkunPenguji } from "../../../lib/akunPenguji.js";
import { samarkanNik } from "../../../lib/nik.js";
import { keSkipTake } from "../../../lib/paginasi.js";
import { buatPasswordSementara, hashPassword } from "../../../lib/password.js";
import { catatAktivitas } from "../../umum/log-aktivitas.repository.js";
import * as repo from "./orang-tua.repository.js";
import type { BuatOrangTuaBody, HubungkanMuridBody, UbahOrangTuaBody } from "./orang-tua.schema.js";

type BarisOrangTua = NonNullable<Awaited<ReturnType<typeof repo.cariById>>>;

/** Bentuk data orang tua yang dikirim ke frontend. NIK selalu disamarkan. */
function keTampilan(ortu: BarisOrangTua) {
  return {
    id: ortu.id,
    nama: ortu.nama,
    nik: samarkanNik(ortu.nik),
    email: ortu.email,
    noHp: ortu.noHp,
    akun: ortu.akun ? { status: ortu.akun.status } : null,
    anak: ortu.anak.map((relasi) => ({
      id: relasi.murid.id,
      nis: relasi.murid.nis,
      nama: relasi.murid.nama,
      kelas: relasi.murid.kelas.namaKelas,
      waliKelas: relasi.murid.kelas.waliKelas?.nama ?? null,
      jenisKelamin: relasi.murid.jenisKelamin,
      aktif: relasi.murid.aktif,
      hubungan: relasi.hubungan,
    })),
  };
}

async function ambilAtau404(id: number) {
  const ortu = await repo.cariById(id);
  if (!ortu) throw new AppError(404, "Data orang tua tidak ditemukan.");
  return ortu;
}

async function pastikanNikBelumDipakai(nik: string, kecualiId?: number) {
  const pemilik = await repo.cariIdDenganNik(nik);
  if (pemilik !== null && pemilik !== kecualiId) throw new AppError(409, "NIK sudah terdaftar untuk orang tua lain.");
}

async function pastikanEmailBelumDipakai(email: string | null | undefined, kecualiId?: number) {
  if (!email) return;
  const pemilik = await repo.cariIdDenganEmail(email);
  if (pemilik !== null && pemilik !== kecualiId) throw new AppError(409, "Email sudah dipakai orang tua lain.");
}

async function pastikanMuridAktif(idMurid: number[]) {
  const ditemukan = await repo.cariMuridAktif(idMurid);
  if (ditemukan.length !== idMurid.length) throw new AppError(422, "Murid yang dipilih tidak ditemukan atau sudah nonaktif.");
}

export async function daftar(filter: repo.FilterOrangTua, page: number, limit: number) {
  const [baris, total, ringkasan] = await Promise.all([
    repo.daftar(filter, keSkipTake(page, limit)),
    repo.hitung(filter),
    repo.hitungRingkasan(),
  ]);

  const persenPunyaAkun = ringkasan.total === 0 ? 0 : Math.round((ringkasan.punyaAkun / ringkasan.total) * 100);

  return {
    data: baris.map(keTampilan),
    total,
    page,
    limit,
    ringkasan: { total: ringkasan.total, persenPunyaAkun, punyaWhatsapp: ringkasan.punyaNoHp },
  };
}

export async function detail(id: number) {
  return keTampilan(await ambilAtau404(id));
}

export async function buat(input: BuatOrangTuaBody, idAdmin: number) {
  await pastikanNikBelumDipakai(input.nik);
  await pastikanEmailBelumDipakai(input.email);

  const idMurid = input.anak.map((a) => a.idMurid);
  if (new Set(idMurid).size !== idMurid.length) throw new AppError(422, "Murid yang sama dipilih lebih dari sekali.");
  if (idMurid.length > 0) await pastikanMuridAktif(idMurid);
  // Proposal: orang tua yang punya akun wajib terhubung ke minimal 1 murid.
  if (input.buatAkun && idMurid.length === 0) {
    throw new AppError(422, "Pilih minimal 1 anak sebelum membuatkan akun login.");
  }

  const passwordSementara = input.buatAkun ? buatPasswordSementara() : null;
  const hasil = await repo.buat({
    nik: input.nik,
    nama: input.nama,
    email: input.email ?? null,
    noHp: input.noHp ?? null,
    anak: input.anak,
    passwordHashAkun: passwordSementara ? await hashPassword(passwordSementara) : null,
  });

  await catatAktivitas({ idAkun: idAdmin, jenis: "KELOLA_ORANG_TUA", deskripsi: `Penambahan data orang tua ${input.nama}`, entitas: "orang_tua", idEntitas: hasil.id });
  if (idMurid.length > 0) {
    await catatAktivitas({ idAkun: idAdmin, jenis: "PEMETAAN_ORANG_TUA", deskripsi: `Pemetaan orang tua ${input.nama} ke ${idMurid.length} murid`, entitas: "orang_tua", idEntitas: hasil.id });
  }
  if (hasil.idAkun !== null) {
    await catatAktivitas({ idAkun: idAdmin, jenis: "BUAT_AKUN", deskripsi: `Pembuatan akun orang tua ${input.nama}`, entitas: "akun", idEntitas: hasil.idAkun });
  }

  // Password sementara hanya dikirim sekali, untuk disalin admin dan diberikan ke orang tua.
  return { id: hasil.id, passwordSementara };
}

export async function ubah(id: number, input: UbahOrangTuaBody, idAdmin: number) {
  const ortu = await ambilAtau404(id);
  // NIK adalah username login orang tua, jadi NIK akun penguji tidak boleh diganti di server demo.
  const nikBerubah = input.nik !== undefined && input.nik !== ortu.nik;
  if (nikBerubah) pastikanBukanAkunPenguji({ nik: ortu.nik });
  if (input.nik) await pastikanNikBelumDipakai(input.nik, id);
  await pastikanEmailBelumDipakai(input.email, id);

  await repo.perbarui(id, { nik: input.nik, nama: input.nama, email: input.email, noHp: input.noHp });
  await catatAktivitas({ idAkun: idAdmin, jenis: "KELOLA_ORANG_TUA", deskripsi: `Perubahan data orang tua ${input.nama ?? ortu.nama}`, entitas: "orang_tua", idEntitas: id });
  return detail(id);
}

export async function hubungkanMurid(id: number, input: HubungkanMuridBody, idAdmin: number) {
  const ortu = await ambilAtau404(id);
  await pastikanMuridAktif([input.idMurid]);
  if (await repo.sudahTerhubung(id, input.idMurid)) throw new AppError(409, "Murid sudah terhubung dengan orang tua ini.");

  await repo.hubungkanMurid(id, input.idMurid, input.hubungan);
  await catatAktivitas({ idAkun: idAdmin, jenis: "PEMETAAN_ORANG_TUA", deskripsi: `Menghubungkan orang tua ${ortu.nama} dengan murid`, entitas: "orang_tua", idEntitas: id });
  return detail(id);
}

export async function lepasMurid(id: number, idMurid: number, idAdmin: number) {
  const ortu = await ambilAtau404(id);
  const terhubung = ortu.anak.some((relasi) => relasi.murid.id === idMurid);
  if (!terhubung) throw new AppError(404, "Murid tidak terhubung dengan orang tua ini.");

  const akunAktif = ortu.akun?.status === "AKTIF";
  const anakTerakhir = ortu.anak.length === 1;
  if (akunAktif && anakTerakhir) {
    throw new AppError(422, "Orang tua dengan akun aktif harus terhubung minimal ke 1 murid. Nonaktifkan akunnya dulu di Kelola Akun.");
  }

  await repo.lepasMurid(id, idMurid);
  await catatAktivitas({ idAkun: idAdmin, jenis: "PEMETAAN_ORANG_TUA", deskripsi: `Melepas murid dari orang tua ${ortu.nama}`, entitas: "orang_tua", idEntitas: id });
  return detail(id);
}

export async function hapus(id: number, idAdmin: number) {
  const ortu = await ambilAtau404(id);
  pastikanBukanAkunPenguji({ nik: ortu.nik });
  // Akun ikut dihapus: orang tua login memakai NIK, jadi tanpa data orang tua akunnya tidak bisa dipakai lagi.
  await repo.hapus(id, ortu.akun?.id ?? null);
  await catatAktivitas({ idAkun: idAdmin, jenis: "KELOLA_ORANG_TUA", deskripsi: `Penghapusan data orang tua ${ortu.nama}`, entitas: "orang_tua", idEntitas: id });
}
