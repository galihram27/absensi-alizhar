import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { KotakError } from './KotakError'

// Component testing: kotak error saat data gagal dimuat.

describe('KotakError', () => {
  it('menampilkan pesan dan tombol Coba lagi yang bisa diklik', async () => {
    const cobaLagi = vi.fn()
    render(<KotakError pesan="Gagal memuat data." onCobaLagi={cobaLagi} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Gagal memuat data.')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(cobaLagi).toHaveBeenCalledTimes(1)
  })
})
