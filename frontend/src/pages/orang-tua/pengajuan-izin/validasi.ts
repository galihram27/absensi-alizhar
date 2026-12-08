import { jumlahHariInklusif, tambahHari, tanggalHariIni } from '@/lib/tanggal'
import type { JenisIzin, Regulasi } from '@/services/izinService'
import { TIPE_LAMPIRAN, UKURAN_MAKS_LAMPIRAN } from './UnggahLampiran'

// Pemeriksaan cepat di browser agar orang tua langsung tahu kesalahannya.
// Aturan resmi tetap dicek ulang di server (PLAN.md Fase 14).

export type IsianIzin = { jenis: JenisIzin; tanggalMulai: string; tanggalSelesai: string; alasan: string; lampiran: File | null }

export const PANJANG_MAKS_ALASAN = 250
const PANJANG_MIN_ALASAN = 5

export function tanggalMulaiPalingAwal(regulasi: Regulasi) {
  return tambahHari(tanggalHariIni(), -regulasi.maksHariMundur)
}

export function lampiranWajib(isian: IsianIzin, regulasi: Regulasi): boolean {
  if (isian.jenis !== 'SAKIT' || !isian.tanggalMulai || !isian.tanggalSelesai) return false
  return jumlahHariInklusif(isian.tanggalMulai, isian.tanggalSelesai) > regulasi.maksHariSakitTanpaLampiran
}

/** Pesan kesalahan file, atau null bila file boleh dipakai. */
export function periksaFile(file: File): string | null {
  if (!TIPE_LAMPIRAN.includes(file.type)) return 'Lampiran harus berupa file PDF, JPG, atau PNG.'
  if (file.size > UKURAN_MAKS_LAMPIRAN) return 'Ukuran lampiran maksimal 5 MB.'
  return null
}

/** Pesan kesalahan pertama, atau null bila isian siap dikirim. */
export function periksaIsian(isian: IsianIzin, regulasi: Regulasi): string | null {
  if (!isian.tanggalMulai || !isian.tanggalSelesai) return 'Tanggal mulai dan selesai wajib diisi.'
  if (isian.tanggalSelesai < isian.tanggalMulai) return 'Tanggal selesai tidak boleh sebelum tanggal mulai.'
  if (isian.tanggalMulai < tanggalMulaiPalingAwal(regulasi)) {
    return `Tanggal mulai paling jauh ${regulasi.maksHariMundur} hari ke belakang.`
  }
  if (isian.alasan.trim().length < PANJANG_MIN_ALASAN) return 'Alasan minimal 5 karakter.'
  if (lampiranWajib(isian, regulasi) && !isian.lampiran) {
    return `Izin sakit lebih dari ${regulasi.maksHariSakitTanpaLampiran} hari wajib melampirkan surat keterangan dokter.`
  }
  return null
}
