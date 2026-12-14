import { expect, test, type Page } from '@playwright/test'
import { AKUN } from './akun.ts'

// End-to-end testing: robot membuka aplikasi di Google Chrome sungguhan,
// mengetik dan menekan tombol seperti pengguna, lalu memeriksa apa yang tampil di layar.
// Frontend, backend, dan database semuanya ikut berjalan.

async function login(page: Page, identifier: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Username / NIK', { exact: true }).fill(identifier)
  await page.getByLabel('Kata Sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk ke Portal' }).click()
}

test.describe('Login dan hak akses', () => {
  test('admin login, melihat dashboard, lalu keluar', async ({ page }) => {
    await login(page, AKUN.admin.identifier, AKUN.admin.password)

    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { name: 'Dashboard Admin' })).toBeVisible()

    await page.getByRole('button', { name: 'Keluar' }).click()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('guru login masuk ke Dashboard Guru Ampu', async ({ page }) => {
    await login(page, AKUN.guru.identifier, AKUN.guru.password)

    await expect(page).toHaveURL(/\/guru$/)
    await expect(page.getByRole('heading', { name: 'Dashboard Guru Ampu' })).toBeVisible()
  })

  test('orang tua login memakai NIK masuk ke Dashboard Orang Tua', async ({ page }) => {
    await login(page, AKUN.orangTua.identifier, AKUN.orangTua.password)

    await expect(page).toHaveURL(/\/orang-tua$/)
    await expect(page.getByRole('heading', { name: 'Dashboard Orang Tua' })).toBeVisible()
  })

  test('password salah ditolak dengan pesan umum', async ({ page }) => {
    await login(page, AKUN.guru.identifier, 'Salah123!')

    await expect(page.getByRole('alert')).toHaveText('Username/NIK atau password salah.')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('akun nonaktif tidak bisa masuk', async ({ page }) => {
    await login(page, AKUN.guruNonaktif.identifier, AKUN.guruNonaktif.password)

    await expect(page.getByRole('alert')).toHaveText('Akun Anda dinonaktifkan. Hubungi admin sekolah.')
  })

  test('halaman admin tanpa login diarahkan ke halaman login', async ({ page }) => {
    await page.goto('/admin/akun')

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('button', { name: 'Masuk ke Portal' })).toBeVisible()
  })

  test('orang tua yang membuka halaman admin dikembalikan ke berandanya', async ({ page }) => {
    await login(page, AKUN.orangTua.identifier, AKUN.orangTua.password)
    await expect(page).toHaveURL(/\/orang-tua$/)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/orang-tua$/)
  })
})
