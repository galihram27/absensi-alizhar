import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusKehadiranBadge, type StatusKehadiran } from './StatusKehadiranBadge'

// Component testing: komponen ditampilkan di halaman tiruan (jsdom) lalu isinya dicek.

describe('StatusKehadiranBadge', () => {
  const kasus: [StatusKehadiran, string, string][] = [
    ['HADIR', 'Hadir', 'bg-status-hadir'],
    ['HADIR_TERLAMBAT', 'Hadir Terlambat', 'bg-status-terlambat'],
    ['IZIN', 'Izin', 'bg-status-izin'],
    ['SAKIT', 'Sakit', 'bg-status-sakit'],
    ['ALFA', 'Alfa', 'bg-status-alfa'],
    ['MENUNGGU', 'Menunggu', 'bg-status-menunggu'],
  ]

  it.each(kasus)('status %s tampil sebagai "%s" dengan warnanya sendiri', (status, label, warnaTitik) => {
    render(<StatusKehadiranBadge status={status} />)
    const badge = screen.getByText(label)
    expect(badge).toBeInTheDocument()
    // Titik warna adalah elemen pertama di dalam badge.
    expect(badge.firstElementChild).toHaveClass(warnaTitik)
  })

  it('label bisa diganti, misalnya "Tidak Hadir" untuk Alfa', () => {
    render(<StatusKehadiranBadge status="ALFA" label="Tidak Hadir" />)
    expect(screen.getByText('Tidak Hadir')).toBeInTheDocument()
    expect(screen.queryByText('Alfa')).not.toBeInTheDocument()
  })
})
