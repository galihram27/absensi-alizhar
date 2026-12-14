import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/lib/AuthContext'
import * as authService from '@/services/authService'
import type { Profil } from '@/services/authService'
import { errorApi } from '@/test/bantuan'
import Login from './Login'

// Integration testing: halaman Login diuji bersama AuthProvider, router, dan komponen formnya.
// Hanya pemanggilan API (services) yang diganti tiruan, jadi test tidak butuh backend.

vi.mock('@/services/authService', async (asli) => ({
  ...(await asli<typeof import('@/services/authService')>()),
  login: vi.fn(),
  me: vi.fn(),
}))
vi.mock('@/services/umumService', () => ({
  ringkasanPublik: vi.fn().mockResolvedValue({ jumlahSiswaAktif: 600, tahunAjaran: { label: 'T.A. 2026/2027 Ganjil' } }),
}))

function profil(isi: Partial<Profil>): Profil {
  return {
    id: 1,
    username: 'admin',
    nama: 'Admin Sekolah',
    role: 'ADMIN',
    harusGantiPassword: false,
    isGuruPiket: false,
    isGuruPiketHariIni: false,
    isWaliKelas: false,
    modeDemo: false,
    ...isi,
  }
}

/** Menampilkan halaman Login di /login. Halaman tujuan diganti teks sederhana agar mudah dicek. */
function bukaHalamanLogin() {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <Login /> },
      { path: '/admin', element: <p>Halaman Dashboard Admin</p> },
      { path: '/guru', element: <p>Halaman Dashboard Guru</p> },
      { path: '/orang-tua', element: <p>Halaman Dashboard Orang Tua</p> },
      { path: '/ganti-password', element: <p>Halaman Ganti Password</p> },
    ],
    { initialEntries: ['/login'] },
  )
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  )
  return { pengguna: userEvent.setup(), router }
}

async function isiDanKirim(pengguna: ReturnType<typeof userEvent.setup>, identifier: string, password: string) {
  if (identifier) await pengguna.type(screen.getByLabelText('Username / NIK'), identifier)
  if (password) await pengguna.type(screen.getByLabelText('Kata Sandi'), password)
  await pengguna.click(screen.getByRole('button', { name: 'Masuk ke Portal' }))
}

describe('Halaman Login', () => {
  beforeEach(() => {
    vi.mocked(authService.login).mockReset()
    // Saat halaman dibuka belum ada sesi login.
    vi.mocked(authService.me).mockRejectedValue(errorApi(401, 'Belum login.'))
  })

  it('kolom kosong menampilkan pesan wajib diisi tanpa memanggil server', async () => {
    const { pengguna } = bukaHalamanLogin()
    await isiDanKirim(pengguna, '', '')

    expect(screen.getByText('Username/NIK wajib diisi.')).toBeInTheDocument()
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('admin yang berhasil login diarahkan ke Dashboard Admin', async () => {
    vi.mocked(authService.login).mockResolvedValue(profil({ role: 'ADMIN' }))
    const { pengguna, router } = bukaHalamanLogin()
    await isiDanKirim(pengguna, '  admin  ', 'Admin123!')

    expect(await screen.findByText('Halaman Dashboard Admin')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
    // Spasi di awal/akhir username dibuang sebelum dikirim.
    expect(authService.login).toHaveBeenCalledWith({ identifier: 'admin', password: 'Admin123!', ingatPerangkat: false })
  })

  it('orang tua yang login memakai NIK diarahkan ke Dashboard Orang Tua', async () => {
    vi.mocked(authService.login).mockResolvedValue(profil({ role: 'ORANG_TUA', username: null }))
    const { pengguna } = bukaHalamanLogin()
    await isiDanKirim(pengguna, '3171000000000001', 'OrangTua123!')

    expect(await screen.findByText('Halaman Dashboard Orang Tua')).toBeInTheDocument()
  })

  it('akun dengan password sementara diarahkan ke Ganti Password', async () => {
    vi.mocked(authService.login).mockResolvedValue(profil({ role: 'GURU', harusGantiPassword: true }))
    const { pengguna } = bukaHalamanLogin()
    await isiDanKirim(pengguna, 'guru.budi', 'Sementara1!')

    expect(await screen.findByText('Halaman Ganti Password')).toBeInTheDocument()
  })

  it('password salah menampilkan pesan dari server dan tetap di halaman login', async () => {
    vi.mocked(authService.login).mockRejectedValue(errorApi(401, 'Username/NIK atau password salah.'))
    const { pengguna, router } = bukaHalamanLogin()
    await isiDanKirim(pengguna, 'guru.budi', 'Salah123!')

    expect(await screen.findByRole('alert')).toHaveTextContent('Username/NIK atau password salah.')
    expect(router.state.location.pathname).toBe('/login')
  })

  it('tombol mata menampilkan dan menyembunyikan kata sandi', async () => {
    const { pengguna } = bukaHalamanLogin()
    const kolomSandi = screen.getByLabelText('Kata Sandi')
    expect(kolomSandi).toHaveAttribute('type', 'password')

    await pengguna.click(screen.getByRole('button', { name: 'Tampilkan kata sandi' }))
    expect(kolomSandi).toHaveAttribute('type', 'text')

    await pengguna.click(screen.getByRole('button', { name: 'Sembunyikan kata sandi' }))
    expect(kolomSandi).toHaveAttribute('type', 'password')
  })

  it('tahun ajaran dari server tampil di halaman', async () => {
    bukaHalamanLogin()
    await waitFor(() => expect(screen.getAllByText('T.A. 2026/2027 Ganjil').length).toBeGreaterThan(0))
  })
})
