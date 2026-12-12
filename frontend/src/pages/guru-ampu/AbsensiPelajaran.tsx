import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, BookOpen, CalendarDays, ChevronLeft, Clock, Loader2, Lock, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/api'
import { formatWaktuRelatif } from '@/lib/format'
import { formatTanggalBerhari } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import { ambilAbsensi, simpanAbsensi, type AbsensiSesi, type StatusPresensi } from '@/services/guruAmpuService'
import { tampilkanPesanTersimpan } from './absensi/PesanTersimpan'
import { TabelPresensi } from './absensi/TabelPresensi'

type PetaStatus = Map<number, StatusPresensi>

/** Status awal di layar = status tersimpan atau prefill izin dari server (null = belum dipilih). */
function statusAwal(data: AbsensiSesi): PetaStatus {
  const peta: PetaStatus = new Map()
  for (const m of data.murid) {
    if (m.status) peta.set(m.idMurid, m.status)
  }
  return peta
}

function hitungPerStatus(peta: PetaStatus): Record<StatusPresensi, number> {
  const jumlah = { HADIR: 0, IZIN: 0, SAKIT: 0, ALFA: 0 }
  for (const status of peta.values()) jumlah[status] += 1
  return jumlah
}

export default function AbsensiPelajaran() {
  const { idJadwal } = useParams()
  const [searchParams] = useSearchParams()
  const tanggal = searchParams.get('tanggal') ?? undefined

  const [data, setData] = useState<AbsensiSesi | null>(null)
  const [status, setStatus] = useState<PetaStatus>(new Map())
  const [error, setError] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  // true bila ada pilihan di layar yang belum disimpan ke server.
  const [adaPerubahan, setAdaPerubahan] = useState(false)

  const tampilkan = useCallback((hasil: AbsensiSesi) => {
    setData(hasil)
    setStatus(statusAwal(hasil))
    setAdaPerubahan(false)
  }, [])

  useEffect(() => {
    let aktif = true
    setData(null)
    setError('')
    ambilAbsensi(Number(idJadwal), tanggal)
      .then((hasil) => aktif && tampilkan(hasil))
      .catch((err: unknown) => aktif && setError(getErrorMessage(err, 'Gagal memuat absensi.')))
    return () => {
      aktif = false
    }
  }, [idJadwal, tanggal, tampilkan])

  if (error) return <GagalMemuat pesan={error} />
  if (!data) return <KerangkaMemuat />

  const terkunci = data.akses === 'TERKUNCI'
  const jumlahBelumDiisi = data.murid.length - status.size

  function ubahStatus(idMurid: number, statusBaru: StatusPresensi) {
    setStatus((lama) => new Map(lama).set(idMurid, statusBaru))
    setAdaPerubahan(true)
  }

  // Murid dengan izin yang sudah disetujui tidak ikut diubah menjadi Hadir.
  function tandaiSemuaHadir() {
    setStatus((lama) => {
      const baru = new Map(lama)
      for (const m of data!.murid) {
        if (!m.izinDisetujui) baru.set(m.idMurid, 'HADIR')
      }
      return baru
    })
    setAdaPerubahan(true)
  }

  async function simpan() {
    if (jumlahBelumDiisi > 0) {
      toast.error(`Masih ada ${jumlahBelumDiisi} siswa yang belum diberi status presensi.`)
      return
    }
    setMenyimpan(true)
    try {
      const entri = data!.murid.map((m) => ({ idMurid: m.idMurid, status: status.get(m.idMurid)! }))
      tampilkan(await simpanAbsensi(data!.sesi.idJadwal, data!.sesi.tanggal, entri))
      tampilkanPesanTersimpan(data!.sesi, hitungPerStatus(status))
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan absensi.'))
    } finally {
      setMenyimpan(false)
    }
  }

  const jumlah = hitungPerStatus(status)
  const sesi = data.sesi
  const propsSimpan = { terkunci, adaPerubahan, waktuSubmit: data.waktuSubmit, jumlahBelumDiisi }

  return (
    <>
      <nav aria-label="Kembali" className="mb-2">
        <Link to="/guru/jadwal" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <ChevronLeft className="size-3.5" />
          Jadwal mengajar
        </Link>
      </nav>
      <div className="mb-5">
        <h1 className="flex items-center gap-2 text-[22px] leading-tight font-bold tracking-[-0.025em] md:text-[26px]">
          Absensi Kelas {sesi.kelas.nama}
          {terkunci && <Lock className="size-4 text-muted-foreground" aria-label="Terkunci" />}
        </h1>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <InfoSesi ikon={BookOpen}>{sesi.mapel.nama}</InfoSesi>
          <InfoSesi ikon={Clock}>
            Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai}, {sesi.jamMulai}–{sesi.jamSelesai}
          </InfoSesi>
          <InfoSesi ikon={CalendarDays}>{formatTanggalBerhari(sesi.tanggal)}</InfoSesi>
        </ul>
      </div>

      {terkunci && (
        // TODO(desain): batas waktu ubah absensi belum final (Pertanyaan Terbuka #17).
        <p className="mb-4 flex max-w-[640px] items-center gap-2 rounded-xl bg-badge-peringatan p-3 text-sm text-badge-peringatan-foreground">
          <Lock className="size-4 shrink-0" />
          Absensi ini terkunci karena tanggal sesinya sudah lewat. Data hanya dapat dilihat.
        </p>
      )}

      <div className="mb-24 gap-6 lg:mb-0 lg:grid lg:grid-cols-[minmax(0,640px)_300px] lg:items-start">
        <Kartu tanpaPadding className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <h2 className="text-[15px] font-bold">
              Daftar siswa <span className="ml-1 text-[13px] font-normal text-muted-foreground">{data.murid.length} siswa</span>
            </h2>
            {!terkunci && (
              <button type="button" onClick={tandaiSemuaHadir} className="text-[13px] font-semibold text-primary hover:underline">
                Tandai semua hadir
              </button>
            )}
          </div>
          <TabelPresensi murid={data.murid} status={status} onUbahStatus={ubahStatus} terkunci={terkunci} />
        </Kartu>

        <PanelRingkasan jumlah={jumlah} menyimpan={menyimpan} onSimpan={() => void simpan()} {...propsSimpan} />
      </div>

      <BarSimpanHP jumlah={jumlah} menyimpan={menyimpan} onSimpan={() => void simpan()} terkunci={terkunci} />
    </>
  )
}

function InfoSesi({ ikon: Ikon, children }: { ikon: LucideIcon; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <Ikon className="size-4 shrink-0" />
      {children}
    </li>
  )
}

const BARIS_RINGKASAN: { status: StatusPresensi; label: string; warna: string }[] = [
  { status: 'HADIR', label: 'Hadir', warna: 'bg-status-hadir/10 text-status-hadir-foreground' },
  { status: 'IZIN', label: 'Izin', warna: 'bg-status-izin/10 text-status-izin-foreground' },
  { status: 'SAKIT', label: 'Sakit', warna: 'bg-status-sakit/10 text-status-sakit-foreground' },
  { status: 'ALFA', label: 'Alfa', warna: 'bg-status-alfa/10 text-status-alfa-foreground' },
]

type PropsPanel = PropsKeterangan & {
  jumlah: Record<StatusPresensi, number>
  menyimpan: boolean
  onSimpan: () => void
}

/** Panel kanan yang menempel saat digulir (layar lebar): jumlah per status dan tombol simpan. */
function PanelRingkasan({ jumlah, menyimpan, onSimpan, ...keterangan }: PropsPanel) {
  return (
    <Kartu className="sticky top-[92px] hidden lg:block">
      <h2 className="text-[15px] font-bold">Ringkasan</h2>
      <ul className="mt-3 divide-y divide-border">
        {BARIS_RINGKASAN.map((b) => (
          <li key={b.status} className="flex items-center justify-between py-2.5">
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', b.warna)}>{b.label}</span>
            <span className="text-[15px] font-bold tabular-nums">{jumlah[b.status]}</span>
          </li>
        ))}
      </ul>
      {!keterangan.terkunci && <TombolSimpan menyimpan={menyimpan} onSimpan={onSimpan} className="mt-4 w-full" />}
      <KeteranganSimpan {...keterangan} />
    </Kartu>
  )
}

type PropsBar = { jumlah: Record<StatusPresensi, number>; menyimpan: boolean; onSimpan: () => void; terkunci: boolean }

/** Bar bawah yang menempel di HP dan tablet: jumlah per status berwarna + tombol simpan. */
function BarSimpanHP({ jumlah, menyimpan, onSimpan, terkunci }: PropsBar) {
  if (terkunci) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <p className="flex flex-1 flex-wrap gap-x-3 text-[13px] font-semibold tabular-nums">
        <span className="text-status-hadir-foreground">{jumlah.HADIR} Hadir</span>
        <span className="text-status-izin-foreground">{jumlah.IZIN} Izin</span>
        <span className="text-status-sakit-foreground">{jumlah.SAKIT} Sakit</span>
        <span className="text-status-alfa-foreground">{jumlah.ALFA} Alfa</span>
      </p>
      <TombolSimpan menyimpan={menyimpan} onSimpan={onSimpan} className="h-11 rounded-xl" />
    </div>
  )
}

function TombolSimpan({ menyimpan, onSimpan, className }: { menyimpan: boolean; onSimpan: () => void; className?: string }) {
  return (
    <Button className={cn('h-10 rounded-[10px] px-5', className)} disabled={menyimpan} onClick={onSimpan}>
      {menyimpan && <Loader2 className="size-4 animate-spin" />}
      Simpan absensi
    </Button>
  )
}

type PropsKeterangan = { terkunci: boolean; adaPerubahan: boolean; waktuSubmit: string | null; jumlahBelumDiisi: number }

/** Teks kecil di bawah tombol simpan: masih ada yang kosong, belum disimpan, atau kapan terakhir disimpan. */
function KeteranganSimpan({ terkunci, adaPerubahan, waktuSubmit, jumlahBelumDiisi }: PropsKeterangan) {
  const kelas = 'mt-3 text-xs leading-relaxed text-muted-foreground'
  if (!terkunci && jumlahBelumDiisi > 0) return <p className={cn(kelas, 'font-medium text-destructive')}>{jumlahBelumDiisi} siswa belum diisi.</p>
  if (waktuSubmit && !adaPerubahan) return <p className={kelas}>Tersimpan {formatWaktuRelatif(waktuSubmit)}.</p>
  if (terkunci) return null
  return <p className={kelas}>Belum disimpan. Orang tua siswa Alfa akan diberi tahu.</p>
}

function KerangkaMemuat() {
  return (
    <div className="space-y-4" role="status" aria-label="Memuat absensi">
      <Skeleton className="h-16 w-80" />
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  )
}

function GagalMemuat({ pesan }: { pesan: string }) {
  return (
    <div role="alert" className="space-y-4 rounded-xl bg-destructive/10 p-6 text-destructive">
      <p className="font-medium">{pesan}</p>
      <Button variant="outline" asChild>
        <Link to="/guru/jadwal">
          <ArrowLeft className="size-4" />
          Kembali ke Jadwal
        </Link>
      </Button>
    </div>
  )
}
