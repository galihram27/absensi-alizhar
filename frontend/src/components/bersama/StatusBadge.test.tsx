import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge'

// Component testing: badge status akun di Kelola Akun dan Data Orang Tua.

describe('StatusBadge', () => {
  it('akun aktif tampil "Aktif" berwarna hijau', () => {
    render(<StatusBadge aktif />)
    expect(screen.getByText('Aktif')).toHaveClass('bg-badge-aktif')
  })

  it('akun nonaktif tampil "Nonaktif" berwarna abu', () => {
    render(<StatusBadge aktif={false} />)
    expect(screen.getByText('Nonaktif')).toHaveClass('bg-badge-nonaktif')
  })
})
