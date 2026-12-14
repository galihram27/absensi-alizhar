import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from './Pagination'

// Component testing: paginasi di bawah tabel (Kelola Akun, Data Orang Tua, Laporan).

describe('Pagination', () => {
  it('menampilkan rentang data dan total', () => {
    render(<Pagination page={2} limit={10} total={148} satuan="siswa" onGantiHalaman={() => {}} />)
    const teks = screen.getByText(/Menampilkan/)
    expect(teks).toHaveTextContent('Menampilkan 11–20 dari 148 siswa')
  })

  it('halaman terakhir hanya sampai jumlah data', () => {
    render(<Pagination page={15} limit={10} total={148} satuan="siswa" onGantiHalaman={() => {}} />)
    expect(screen.getByText(/Menampilkan/)).toHaveTextContent('141–148')
  })

  it('data kosong menampilkan 0–0 dan tanpa tombol halaman', () => {
    render(<Pagination page={1} limit={10} total={0} satuan="siswa" onGantiHalaman={() => {}} />)
    expect(screen.getByText(/Menampilkan/)).toHaveTextContent('0–0 dari 0')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('nomor halaman yang jauh diganti "…"', () => {
    render(<Pagination page={5} limit={10} total={120} satuan="siswa" onGantiHalaman={() => {}} />)
    // Halaman 5 dari 12: 1 … 4 5 6 … 12
    for (const nomor of ['1', '4', '5', '6', '12']) {
      expect(screen.getByRole('button', { name: nomor })).toBeInTheDocument()
    }
    expect(screen.queryByRole('button', { name: '2' })).not.toBeInTheDocument()
    expect(screen.getAllByText('…')).toHaveLength(2)
    expect(screen.getByRole('button', { name: '5' })).toHaveAttribute('aria-current', 'page')
  })

  it('tombol Sebelumnya nonaktif di halaman pertama', () => {
    render(<Pagination page={1} limit={10} total={30} satuan="siswa" onGantiHalaman={() => {}} />)
    expect(screen.getByRole('button', { name: 'Halaman sebelumnya' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Halaman berikutnya' })).toBeEnabled()
  })

  it('tombol Berikutnya nonaktif di halaman terakhir', () => {
    render(<Pagination page={3} limit={10} total={30} satuan="siswa" onGantiHalaman={() => {}} />)
    expect(screen.getByRole('button', { name: 'Halaman berikutnya' })).toBeDisabled()
  })

  it('klik tombol memanggil onGantiHalaman dengan nomor yang benar', async () => {
    const gantiHalaman = vi.fn()
    render(<Pagination page={2} limit={10} total={30} satuan="siswa" onGantiHalaman={gantiHalaman} />)
    const pengguna = userEvent.setup()

    await pengguna.click(screen.getByRole('button', { name: 'Halaman berikutnya' }))
    await pengguna.click(screen.getByRole('button', { name: 'Halaman sebelumnya' }))
    await pengguna.click(screen.getByRole('button', { name: '3' }))

    expect(gantiHalaman.mock.calls).toEqual([[3], [1], [3]])
  })
})
