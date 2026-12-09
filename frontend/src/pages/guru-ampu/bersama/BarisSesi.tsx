import { Link } from 'react-router'
import { ChevronRight, Clock, UserCheck, Users } from 'lucide-react'
import { formatRentangJam, LABEL_HARI } from '@/lib/format'
import { useAuth } from '@/lib/AuthContext'
import { cn } from '@/lib/utils'
import type { SesiGuru, StatusSesiGuru } from '@/services/guruAmpuService'

const TAMPILAN_STATUS: Record<StatusSesiGuru, { label: string; kelas: string }> = {
  SELESAI: { label: 'Presensi Selesai', kelas: 'bg-badge-aktif text-badge-aktif-foreground' },
  BELUM_DIABSEN: { label: 'Belum Diabsen', kelas: 'bg-badge-bahaya text-badge-bahaya-foreground' },
  MENUNGGU: { label: 'Menunggu Jam Pelajaran', kelas: 'bg-badge-peringatan text-badge-peringatan-foreground' },
}

type Props = {
  sesi: SesiGuru
  /** Tanggal hari ini (YYYY-MM-DD): tombol "Buka Absensi" hanya untuk sesi hari ini (mode demo: juga hari yang sudah lewat). */
  hariIni: string
  /** Dashboard menampilkan kotak "SESI 01"; halaman Jadwal tidak. */
  tampilkanNomorSesi?: boolean
  /** Halaman Jadwal "Semua Hari" perlu nama hari di setiap sesi. */
  tampilkanHari?: boolean
}

/** Satu baris sesi mengajar di kartu "Jadwal Pelajaran Hari Ini" (dashboard & jadwal mingguan). */
export function BarisSesi({ sesi, hariIni, tampilkanNomorSesi = false, tampilkanHari = false }: Props) {
  const status = TAMPILAN_STATUS[sesi.status]
  const sudahSelesai = sesi.status === 'SELESAI'
  const tautanAbsensi = `/guru/absensi/${sesi.idJadwal}?tanggal=${sesi.tanggal}`
  const { user } = useAuth()
  // Server demo membuka absensi tanggal yang sudah lewat (PLAN.md Fase 15 butir 8), jadi tombolnya ikut tampil.
  const bolehDibuka = sesi.tanggal === hariIni || (user?.modeDemo === true && sesi.tanggal < hariIni)

  return (
    // Di HP tombol aksi turun ke bawah selebar kartu, agar kolom info kelas tidak terjepit.
    <div className="flex flex-col gap-3 rounded-xl bg-muted p-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
        {tampilkanNomorSesi && <KotakNomorSesi nomor={sesi.sesiKe} disorot={!sudahSelesai} />}

        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {tampilkanHari && (
              <span className="rounded-md bg-card px-2 py-0.5 text-xs font-medium">{LABEL_HARI[sesi.hari]}</span>
            )}
            <span className="font-semibold">Kelas {sesi.kelas.nama}</span>
            <Titik />
            <span className="text-sm text-muted-foreground">{sesi.ruang.nama}</span>
            <Titik />
            <span className="text-sm font-medium text-primary">{sesi.mapel.nama}</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {formatRentangJam(sesi.jamMulai, sesi.jamSelesai)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" />
              {sesi.jumlahSiswa} Siswa
            </span>
            <span>
              Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai}
            </span>
          </p>
          <span className={cn('inline-block rounded px-1.5 py-0.5 text-xs font-medium', status.kelas)}>{status.label}</span>
        </div>
      </div>

      {sudahSelesai && (
        <Link
          to={tautanAbsensi}
          className="inline-flex items-center justify-center gap-1 rounded-lg border bg-card px-4 py-2 text-sm font-medium hover:bg-surface"
        >
          Lihat Rekap
          <ChevronRight className="size-4" />
        </Link>
      )}

      {/* TODO(desain): sesi hari lain yang belum diabsen tidak punya aksi; aturan buka/kunci absensi di Fase 11. */}
      {!sudahSelesai && bolehDibuka && (
        <div className="flex items-center justify-between gap-4">
          {sesi.status === 'MENUNGGU' && <span className="text-xs font-medium text-destructive">Belum Diabsen</span>}
          <Link
            to={tautanAbsensi}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground hover:bg-primary/90 sm:flex-none"
          >
            <UserCheck className="size-4" />
            Buka Absensi
          </Link>
        </div>
      )}
    </div>
  )
}

function KotakNomorSesi({ nomor, disorot }: { nomor: number; disorot: boolean }) {
  return (
    <span
      className={cn(
        'flex size-12 shrink-0 flex-col items-center justify-center rounded-lg leading-none text-primary',
        disorot ? 'bg-badge-aktif' : 'bg-card',
      )}
    >
      <span className="text-[10px] font-semibold">SESI</span>
      <span className="text-lg font-semibold">{String(nomor).padStart(2, '0')}</span>
    </span>
  )
}

function Titik() {
  return <span className="size-1 rounded-full bg-muted-foreground/60" aria-hidden="true" />
}
