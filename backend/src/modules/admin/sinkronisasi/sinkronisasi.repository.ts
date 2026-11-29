import type { StatusSinkronisasi } from "@prisma/client";
import { prisma } from "../../../lib/prisma.js";
import type { DataSumber, MuridSumber } from "./sinkronisasi.schema.js";

export type RencanaMurid = { buat: MuridSumber[]; ubah: MuridSumber[]; nonaktifkanNis: string[] };

export async function adaSinkronisasiBerjalanSejak(batas: Date): Promise<boolean> {
  const jumlah = await prisma.logSinkronisasi.count({ where: { status: "BERJALAN", waktuMulai: { gte: batas } } });
  return jumlah > 0;
}

export async function buatLogBerjalan(idAkun: number | null, sumber: string) {
  return prisma.logSinkronisasi.create({ data: { idAkun, sumber, status: "BERJALAN" } });
}

export async function selesaikanLog(
  id: number,
  hasil: { status: StatusSinkronisasi; ditambah: number; diperbarui: number; dinonaktifkan: number; pesan: string },
) {
  return prisma.logSinkronisasi.update({
    where: { id },
    data: {
      status: hasil.status,
      waktuSelesai: new Date(),
      jumlahDitambah: hasil.ditambah,
      jumlahDiperbarui: hasil.diperbarui,
      jumlahDinonaktifkan: hasil.dinonaktifkan,
      pesan: hasil.pesan,
    },
  });
}

/** Kondisi murid saat ini, untuk dibandingkan dengan data sumber. */
export async function ambilSemuaMurid() {
  return prisma.murid.findMany({
    select: { nis: true, nama: true, jenisKelamin: true, aktif: true, kelas: { select: { namaKelas: true } } },
  });
}

/**
 * Terapkan seluruh data sumber dalam SATU transaksi: bila ada yang gagal, semua dibatalkan.
 * Urutan penting: guru dulu (dipakai wali kelas), lalu kelas (dipakai murid), lalu murid.
 */
export async function terapkanSinkronisasi(data: DataSumber, rencana: RencanaMurid) {
  await prisma.$transaction(
    async (tx) => {
      for (const m of data.mapel) {
        await tx.mataPelajaran.upsert({
          where: { kodeSumber: m.kode },
          create: { kodeSumber: m.kode, namaMapel: m.nama },
          update: { namaMapel: m.nama },
        });
      }

      for (const r of data.ruang) {
        await tx.ruang.upsert({
          where: { kodeSumber: r.kode },
          create: { kodeSumber: r.kode, namaRuang: r.nama, gedung: r.gedung ?? null },
          update: { namaRuang: r.nama, gedung: r.gedung ?? null },
        });
      }

      for (const g of data.guru) {
        const isi = { nama: g.nama, nip: g.nip ?? null, email: g.email ?? null, aktif: true };
        await tx.guru.upsert({ where: { kodeSumber: g.kode }, create: { kodeSumber: g.kode, ...isi }, update: isi });
      }
      // Guru yang tidak ada lagi di sumber tidak dihapus, hanya dinonaktifkan.
      await tx.guru.updateMany({
        where: { kodeSumber: { notIn: data.guru.map((g) => g.kode) }, NOT: { kodeSumber: null } },
        data: { aktif: false },
      });

      const semuaGuru = await tx.guru.findMany({ select: { id: true, kodeSumber: true } });
      const idGuruDariKode = new Map(semuaGuru.map((g) => [g.kodeSumber, g.id]));
      for (const k of data.kelas) {
        const idWaliKelas = k.waliKelas ? (idGuruDariKode.get(k.waliKelas) ?? null) : null;
        await tx.kelas.upsert({
          where: { namaKelas: k.nama },
          create: { namaKelas: k.nama, tingkat: k.tingkat, idWaliKelas },
          update: { tingkat: k.tingkat, idWaliKelas },
        });
      }

      const semuaKelas = await tx.kelas.findMany({ select: { id: true, namaKelas: true } });
      const idKelasDariNama = new Map(semuaKelas.map((k) => [k.namaKelas, k.id]));
      const isiMurid = (m: MuridSumber) => ({
        nama: m.nama,
        jenisKelamin: m.jenisKelamin ?? null,
        idKelas: idKelasDariNama.get(m.kelas)!, // sudah divalidasi di service
        aktif: true,
      });

      if (rencana.buat.length > 0) {
        await tx.murid.createMany({ data: rencana.buat.map((m) => ({ nis: m.nis, ...isiMurid(m) })) });
      }
      for (const m of rencana.ubah) {
        await tx.murid.update({ where: { nis: m.nis }, data: isiMurid(m) });
      }
      if (rencana.nonaktifkanNis.length > 0) {
        await tx.murid.updateMany({ where: { nis: { in: rencana.nonaktifkanNis } }, data: { aktif: false } });
      }
    },
    { timeout: 60_000 },
  );
}

export async function daftarLog(limit: number) {
  return prisma.logSinkronisasi.findMany({
    orderBy: { waktuMulai: "desc" },
    take: limit,
    select: {
      id: true,
      sumber: true,
      status: true,
      waktuMulai: true,
      waktuSelesai: true,
      jumlahDitambah: true,
      jumlahDiperbarui: true,
      jumlahDinonaktifkan: true,
      pesan: true,
    },
  });
}
