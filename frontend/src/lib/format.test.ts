import { describe, expect, it } from 'vitest'
import {
  formatJam,
  formatNoHp,
  formatPersen,
  formatRentangJam,
  formatTanggalPanjang,
  formatTanggalPendek,
  formatWaktuRelatif,
  inisial,
} from './format'

// Unit testing: fungsi format diuji tanpa tampilan dan tanpa server.
// Semua waktu ditulis dalam UTC (akhiran Z) lalu dicek hasilnya dalam WIB (UTC+7).

describe('formatTanggalPanjang', () => {
  it('menampilkan nama hari dan bulan dalam Bahasa Indonesia', () => {
    expect(formatTanggalPanjang('2026-11-16T03:00:00Z')).toBe('Senin, 16 November 2026')
  })

  it('memakai tanggal WIB, bukan UTC', () => {
    // 15 Nov pukul 20.00 UTC = 16 Nov pukul 03.00 WIB
    expect(formatTanggalPanjang('2026-11-15T20:00:00Z')).toBe('Senin, 16 November 2026')
  })
})

describe('formatTanggalPendek dan formatJam', () => {
  it('menampilkan tanggal singkat tanpa titik', () => {
    expect(formatTanggalPendek('2026-11-16T03:00:00Z')).toBe('16 Nov 2026')
  })

  it('menampilkan jam 24 jam dengan titik dua', () => {
    expect(formatJam('2026-11-16T00:15:00Z')).toBe('07:15')
    expect(formatJam('2026-11-16T12:05:00Z')).toBe('19:05')
  })
})

describe('formatWaktuRelatif', () => {
  const sekarang = new Date('2026-11-16T05:00:00Z') // Senin 16 Nov, 12.00 WIB

  it('hari yang sama ditulis "Hari ini"', () => {
    expect(formatWaktuRelatif('2026-11-16T00:15:00Z', sekarang)).toBe('Hari ini, 07:15 WIB')
  })

  it('sehari sebelumnya ditulis "Kemarin"', () => {
    expect(formatWaktuRelatif('2026-11-15T12:22:00Z', sekarang)).toBe('Kemarin, 19:22 WIB')
  })

  it('lebih lama dari kemarin ditulis tanggalnya', () => {
    expect(formatWaktuRelatif('2026-10-12T07:05:00Z', sekarang)).toBe('12 Okt 2026, 14:05 WIB')
  })
})

describe('formatPersen', () => {
  it('satu angka desimal dengan koma', () => {
    expect(formatPersen(97.5)).toBe('97,5%')
    expect(formatPersen(100)).toBe('100,0%')
    expect(formatPersen(33.333)).toBe('33,3%')
  })
})

describe('formatNoHp', () => {
  it('mengelompokkan nomor menjadi 4-4-sisanya', () => {
    expect(formatNoHp('081288349910')).toBe('0812-8834-9910')
    expect(formatNoHp('0832525454464')).toBe('0832-5254-54464')
  })

  it('membuang karakter selain angka', () => {
    expect(formatNoHp('0812 8834-9910')).toBe('0812-8834-9910')
  })

  it('nomor kosong ditampilkan "-"', () => {
    expect(formatNoHp(null)).toBe('-')
    expect(formatNoHp('')).toBe('-')
  })

  it('nomor pendek (8 digit atau kurang) tidak dikelompokkan', () => {
    expect(formatNoHp('12345678')).toBe('12345678')
  })
})

describe('inisial', () => {
  it('mengambil huruf pertama dari dua kata pertama', () => {
    expect(inisial('Budi Santoso')).toBe('BS')
    expect(inisial('siti')).toBe('S')
  })

  it('mengabaikan sapaan dan gelar setelah koma', () => {
    expect(inisial('Ust. Ahmad Fauzi, S.Pd.')).toBe('AF')
    expect(inisial('Ibu Rina Wati')).toBe('RW')
  })

  it('nama kosong menghasilkan "?"', () => {
    expect(inisial('')).toBe('?')
  })
})

describe('formatRentangJam', () => {
  it('menggabungkan jam mulai dan selesai', () => {
    expect(formatRentangJam('07:15', '07:55')).toBe('07:15 – 07:55 WIB')
  })
})
