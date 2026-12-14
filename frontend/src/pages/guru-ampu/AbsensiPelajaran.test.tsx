import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ambilAbsensi, simpanAbsensi, type AbsensiSesi } from '@/services/guruAmpuService'
import { errorApi } from '@/test/bantuan'
import AbsensiPelajaran from './AbsensiPelajaran'

// Integration testing: halaman Absensi Pelajaran diuji bersama komponen di dalamnya
// (kartu sesi, rekap, tabel presensi, tombol status). Hanya API yang diganti tiruan.

vi.mock('@/services/guruAmpuService', () => ({
  ambilAbsensi: vi.fn(),
  simpanAbsensi: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

// Data sintetis, bukan data murid asli.
function dataSesi(isi: Partial<AbsensiSesi> = {}): AbsensiSesi {
  return {
    sesi: {
      idJadwal: 12,
      tanggal: '2026-03-23',
      hari: 'SENIN',
      sesiKe: 1,
      jamKeMulai: 1,
      jamKeSelesai: 2,
      jamMulai: '07:00',
      jamSelesai: '08:20',
      kelas: { id: 1, nama: '7A' },
      mapel: { id: 1, nama: 'Matematika' },
      ruang: { nama: 'R.101', gedung: null },
    },
    pekanKe: 10,
    akses: 'TERBUKA',
    sudahDisimpan: false,
    waktuSubmit: null,
    murid: [
      { idMurid: 1, nis: '26001', nama: 'Andi Pratama', jenisKelamin: 'LAKI_LAKI', status: null, izinDisetujui: null },
      { idMurid: 2, nis: '26002', nama: 'Bunga Lestari', jenisKelamin: 'PEREMPUAN', status: null, izinDisetujui: null },
      { idMurid: 3, nis: '26003', nama: 'Citra Ayu', jenisKelamin: 'PEREMPUAN', status: 'SAKIT', izinDisetujui: 'SAKIT' },
    ],
    ...isi,
  }
}

function bukaHalaman() {
  const router = createMemoryRouter(
    [
      { path: '/guru/absensi/:idJadwal', element: <AbsensiPelajaran /> },
      { path: '/guru/jadwal', element: <p>Halaman Jadwal Mengajar</p> },
    ],
    { initialEntries: ['/guru/absensi/12'] },
  )
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

/**
 * Tabel layar lebar dan kartu HP sama-sama ada di halaman (CSS tidak diterapkan di jsdom),
 * jadi ambil grup tombol pertama milik siswa tersebut.
 */
function tombolStatus(namaSiswa: string, label: string) {
  const grup = screen.getAllByRole('radiogroup', { name: `Status presensi ${namaSiswa}` })[0]!
  return within(grup).getByRole('radio', { name: label })
}

function chipRekap(label: string) {
  return screen.getByText(`${label}:`, { exact: false, selector: 'span' })
}

describe('Halaman Absensi Pelajaran', () => {
  beforeEach(() => {
    vi.mocked(ambilAbsensi).mockReset()
    vi.mocked(simpanAbsensi).mockReset()
    vi.mocked(toast.success).mockReset()
    vi.mocked(toast.error).mockReset()
  })

  it('menampilkan sesi, daftar siswa, dan status izin yang sudah disetujui', async () => {
    vi.mocked(ambilAbsensi).mockResolvedValue(dataSesi())
    bukaHalaman()

    expect(await screen.findByRole('heading', { name: /Kelas 7A/ })).toHaveTextContent('Matematika')
    expect(ambilAbsensi).toHaveBeenCalledWith(12, undefined)
    expect(screen.getAllByText('Andi Pratama').length).toBeGreaterThan(0)
    expect(tombolStatus('Citra Ayu', 'Sakit')).toHaveAttribute('aria-checked', 'true')
    expect(chipRekap('Sakit')).toHaveTextContent('Sakit: 1')
  })

  it('tidak bisa menyimpan jika masih ada siswa yang belum diberi status', async () => {
    vi.mocked(ambilAbsensi).mockResolvedValue(dataSesi())
    const pengguna = bukaHalaman()
    await screen.findByRole('heading', { name: /Kelas 7A/ })

    await pengguna.click(screen.getByRole('button', { name: 'Simpan Absensi' }))

    expect(toast.error).toHaveBeenCalledWith('Masih ada 2 siswa yang belum diberi status presensi.')
    expect(simpanAbsensi).not.toHaveBeenCalled()
  })

  it('Tandai Semua Hadir tidak mengubah siswa yang izinnya sudah disetujui', async () => {
    vi.mocked(ambilAbsensi).mockResolvedValue(dataSesi())
    const pengguna = bukaHalaman()
    await screen.findByRole('heading', { name: /Kelas 7A/ })

    await pengguna.click(screen.getByRole('button', { name: 'Tandai Semua Hadir' }))

    expect(chipRekap('Hadir')).toHaveTextContent('Hadir: 2')
    expect(tombolStatus('Citra Ayu', 'Sakit')).toHaveAttribute('aria-checked', 'true')
  })

  it('memilih status lalu menyimpan mengirim data yang benar ke server', async () => {
    vi.mocked(ambilAbsensi).mockResolvedValue(dataSesi())
    vi.mocked(simpanAbsensi).mockImplementation(async (_id, _tanggal, entri) =>
      dataSesi({ sudahDisimpan: true, murid: dataSesi().murid.map((m) => ({ ...m, status: entri.find((e) => e.idMurid === m.idMurid)!.status })) }),
    )
    const pengguna = bukaHalaman()
    await screen.findByRole('heading', { name: /Kelas 7A/ })

    await pengguna.click(tombolStatus('Andi Pratama', 'Hadir'))
    await pengguna.click(tombolStatus('Bunga Lestari', 'Alfa'))
    expect(chipRekap('Alfa')).toHaveTextContent('Alfa: 1')

    await pengguna.click(screen.getByRole('button', { name: 'Simpan Absensi' }))

    expect(simpanAbsensi).toHaveBeenCalledWith(12, '2026-03-23', [
      { idMurid: 1, status: 'HADIR' },
      { idMurid: 2, status: 'ALFA' },
      { idMurid: 3, status: 'SAKIT' },
    ])
    expect(toast.success).toHaveBeenCalledWith('Absensi kelas 7A berhasil disimpan', expect.anything())
  })

  it('absensi yang terkunci hanya bisa dilihat', async () => {
    vi.mocked(ambilAbsensi).mockResolvedValue(dataSesi({ akses: 'TERKUNCI' }))
    bukaHalaman()

    expect(await screen.findByText(/Absensi ini terkunci/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Simpan Absensi' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tandai Semua Hadir' })).not.toBeInTheDocument()
    expect(tombolStatus('Andi Pratama', 'Hadir')).toBeDisabled()
  })

  it('gagal memuat menampilkan pesan dari server dan tautan kembali', async () => {
    vi.mocked(ambilAbsensi).mockRejectedValue(errorApi(403, 'Anda tidak mengampu jadwal ini.'))
    bukaHalaman()

    expect(await screen.findByRole('alert')).toHaveTextContent('Anda tidak mengampu jadwal ini.')
    expect(screen.getByRole('link', { name: 'Kembali ke Jadwal' })).toHaveAttribute('href', '/guru/jadwal')
  })
})
