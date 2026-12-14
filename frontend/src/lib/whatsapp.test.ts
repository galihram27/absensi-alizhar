import { describe, expect, it } from 'vitest'
import { tautanWhatsApp } from './whatsapp'

// Unit testing: tautan chat WhatsApp untuk tombol "Hubungi" orang tua.

describe('tautanWhatsApp', () => {
  it('mengganti 0 di depan dengan kode negara 62', () => {
    expect(tautanWhatsApp('081234567890')).toBe('https://wa.me/6281234567890')
  })

  it('nomor yang sudah memakai 62 tidak diubah', () => {
    expect(tautanWhatsApp('+62 812-3456-7890')).toBe('https://wa.me/6281234567890')
  })

  it('nomor kosong tidak menghasilkan tautan', () => {
    expect(tautanWhatsApp(null)).toBeNull()
  })
})
