import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { getHealth } from '@/services/healthService'

// TODO(desain): halaman sementara Fase 1 untuk memeriksa koneksi API & token warna.
// Diganti halaman Login di Fase 4.
export default function Beranda() {
  const [status, setStatus] = useState<'memuat' | 'ok' | 'gagal'>('memuat')
  const [pesan, setPesan] = useState('')

  useEffect(() => {
    getHealth()
      .then((res) => {
        setStatus(res.status === 'ok' ? 'ok' : 'gagal')
      })
      .catch((err: unknown) => {
        setStatus('gagal')
        setPesan(getErrorMessage(err))
      })
  }, [])

  return (
    <main className="min-h-screen bg-surface p-8">
      <div className="mx-auto max-w-xl space-y-6 rounded-xl bg-card p-8 shadow-sm">
        <div>
          <h1 className="text-2xl">Al-Izhar</h1>
          <p className="text-muted-foreground">Sistem Monitoring Orang Tua &amp; Absensi</p>
        </div>

        <p>
          Status API:{' '}
          {status === 'memuat' && <span className="text-muted-foreground">memeriksa…</span>}
          {status === 'ok' && <span className="font-semibold text-primary">terhubung</span>}
          {status === 'gagal' && <span className="font-semibold text-destructive">gagal — {pesan}</span>}
        </p>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border-t-4 border-accent-green bg-card p-3 shadow-sm">Hijau</div>
          <div className="rounded-xl border-t-4 border-accent-purple bg-card p-3 shadow-sm">Ungu</div>
          <div className="rounded-xl border-t-4 border-accent-red bg-card p-3 shadow-sm">Merah</div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full bg-badge-guru px-3 py-1 text-badge-guru-foreground">Guru</span>
          <span className="rounded-full bg-badge-orang-tua px-3 py-1 text-badge-orang-tua-foreground">Orang Tua</span>
          <span className="rounded-full bg-badge-admin px-3 py-1 text-badge-admin-foreground">Admin</span>
          <span className="rounded-full bg-badge-aktif px-3 py-1 text-badge-aktif-foreground">Aktif</span>
        </div>

        <Button className="w-full">Tombol Primary</Button>
      </div>
    </main>
  )
}
