import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DialogKonfirmasi } from './DialogKonfirmasi'

// Component testing: dialog "Yakin?" sebelum hapus akun atau reset password.

function tampilkan(props: Partial<Parameters<typeof DialogKonfirmasi>[0]> = {}) {
  const onKonfirmasi = vi.fn()
  const onBatal = vi.fn()
  render(
    <DialogKonfirmasi
      terbuka
      judul="Hapus akun?"
      pesan="Akun guru.budi akan dihapus."
      labelAksi="Hapus"
      berbahaya
      onKonfirmasi={onKonfirmasi}
      onBatal={onBatal}
      {...props}
    />,
  )
  return { onKonfirmasi, onBatal }
}

describe('DialogKonfirmasi', () => {
  it('menyebut nama objek dan memakai tombol merah untuk aksi berbahaya', () => {
    tampilkan()
    expect(screen.getByRole('dialog', { name: 'Hapus akun?' })).toHaveTextContent('Akun guru.budi akan dihapus.')
    expect(screen.getByRole('button', { name: 'Hapus' })).toHaveClass('bg-destructive')
  })

  it('tombol Hapus dan Batal memanggil fungsinya masing-masing', async () => {
    const { onKonfirmasi, onBatal } = tampilkan()
    const pengguna = userEvent.setup()

    await pengguna.click(screen.getByRole('button', { name: 'Hapus' }))
    await pengguna.click(screen.getByRole('button', { name: 'Batal' }))

    expect(onKonfirmasi).toHaveBeenCalledTimes(1)
    expect(onBatal).toHaveBeenCalledTimes(1)
  })

  it('selama diproses kedua tombol nonaktif', () => {
    tampilkan({ memproses: true })
    expect(screen.getByRole('button', { name: 'Hapus' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Batal' })).toBeDisabled()
  })

  it('dialog tertutup tidak menampilkan apa pun', () => {
    tampilkan({ terbuka: false })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
