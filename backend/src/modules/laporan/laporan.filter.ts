import type { Prisma } from "@prisma/client";
import { keTanggalDb, keWaktuJakarta } from "../../lib/waktu.js";
import type { FilterData } from "./laporan.schema.js";

// Potongan kondisi Prisma yang dipakai beberapa repository laporan.

/** Kolom @db.Date di antara tanggal mulai & selesai (inklusif). */
export function rentangTanggal(filter: Pick<FilterData, "dari" | "sampai">) {
  return { gte: keTanggalDb(filter.dari), lte: keTanggalDb(filter.sampai) };
}

/** Kolom timestamptz dari pukul 00:00 hari pertama sampai 23:59:59 hari terakhir (jam Jakarta). */
export function rentangWaktu(filter: Pick<FilterData, "dari" | "sampai">) {
  const akhirHari = new Date(keWaktuJakarta(filter.sampai, "23:59").getTime() + 59_999);
  return { gte: keWaktuJakarta(filter.dari, "00:00"), lte: akhirHari };
}

/** Kondisi murid: rombel/tingkat tertentu + pencarian nama atau NIS. */
export function kondisiMurid(filter: Pick<FilterData, "tingkat" | "idKelas" | "search">): Prisma.MuridWhereInput {
  const kondisi: Prisma.MuridWhereInput = {};
  if (filter.idKelas) kondisi.idKelas = filter.idKelas;
  else if (filter.tingkat) kondisi.kelas = { tingkat: filter.tingkat };
  if (filter.search) {
    kondisi.OR = [{ nama: { contains: filter.search, mode: "insensitive" } }, { nis: { contains: filter.search } }];
  }
  return kondisi;
}
