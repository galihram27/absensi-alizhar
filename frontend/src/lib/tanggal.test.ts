import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  awalBulanIni,
  daftarBulanTerakhir,
  formatTanggalBerhari,
  formatTanggalSingkat,
  jumlahHariInklusif,
  namaBulan,
  tambahHari,
  tanggalHariIni,
} from './tanggal'

// Unit testing: fungsi tanggal untuk input form dan query API.

describe('tanggalHariIni dan awalBulanIni', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('memakai tanggal WIB walaupun di UTC masih hari sebelumnya', () => {
    // 31 Okt pukul 18.00 UTC = 1 Nov pukul 01.00 WIB
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-31T18:00:00Z'))
    expect(tanggalHariIni()).toBe('2026-11-01')
    expect(awalBulanIni()).toBe('2026-11-01')
  })

  it('daftarBulanTerakhir mundur melewati pergantian tahun', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-02-10T03:00:00Z'))
    expect(daftarBulanTerakhir(3)).toEqual(['2026-02', '2026-01', '2025-12'])
  })
})

describe('format tanggal "YYYY-MM-DD"', () => {
  it('formatTanggalSingkat', () => {
    expect(formatTanggalSingkat('2026-11-16')).toBe('16 Nov 2026')
    expect(formatTanggalSingkat('2026-08-01')).toBe('01 Agu 2026')
  })

  it('formatTanggalBerhari', () => {
    expect(formatTanggalBerhari('2026-11-16')).toBe('Senin, 16 Nov 2026')
  })

  it('namaBulan gaya panjang dan pendek', () => {
    expect(namaBulan('2026-11')).toBe('November 2026')
    expect(namaBulan('2026-11', 'short')).toBe('Nov 2026')
  })
})

describe('hitungan hari', () => {
  it('tambahHari maju dan mundur, termasuk lewat akhir bulan', () => {
    expect(tambahHari('2026-11-30', 1)).toBe('2026-12-01')
    expect(tambahHari('2026-03-23', -7)).toBe('2026-03-16')
  })

  it('jumlahHariInklusif menghitung hari mulai dan selesai', () => {
    expect(jumlahHariInklusif('2026-03-24', '2026-03-24')).toBe(1)
    expect(jumlahHariInklusif('2026-03-26', '2026-04-25')).toBe(31)
  })
})
