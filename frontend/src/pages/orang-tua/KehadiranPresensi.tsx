import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { PemilihAnak } from '@/components/layout/PemilihAnak'
import { Skeleton } from '@/components/ui/skeleton'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { namaBulan, tanggalHariIni } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import {
  ambilKehadiranHarian,
  ambilKehadiranSemester,
  type KehadiranHarian,
  type KehadiranSemester,
  type RingkasanPeriode,
} from '@/services/portalOrangTuaService'
import { LegendaStatus } from './bersama/LegendaStatus'
import { MenungguAnak } from './bersama/MenungguAnak'
import { BarisRingkasan, itemRingkasan, KartuRingkasanHp, teksPersen, type ItemRingkasan } from './kehadiran/RingkasanPeriode'
import { TabelHarian } from './kehadiran/TabelHarian'
import { TabelSemester } from './kehadiran/TabelSemester'

const INTERVAL_POLLING_MS = 60_000
const POLA_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/

type Tab = 'minggu' | 'bulan' | 'semester'

const TAB: { nilai: Tab; label: string; labelHp: string }[] = [
  { nilai: 'minggu', label: 'Minggu ini', labelHp: 'Minggu' },
  { nilai: 'bulan', label: 'Bulan ini', labelHp: 'Bulan' },
  { nilai: 'semester', label: 'Semester', labelHp: 'Semester' },
]

const formatTanggalTahun = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const formatTanggalBulan = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "7–11 Des 2026" bila sebulan, selain itu "13 Jul – 18 Des 2026". */
function rentangSingkat(dari: string, sampai: string): string {
  const akhir = formatTanggalTahun.format(new Date(`${sampai}T00:00:00Z`))
  if (dari.slice(0, 7) === sampai.slice(0, 7)) return `${Number(dari.slice(8))}–${akhir}`
  return `${formatTanggalBulan.format(new Date(`${dari}T00:00:00Z`))} – ${akhir}`
}

function labelSemester(data: KehadiranSemester | null): string {
  if (!data) return 'Rekap per bulan selama semester aktif.'
  const semester = data.semester === 'GANJIL' ? 'Ganjil' : 'Genap'
  return `Rekap per bulan selama Semester ${semester} ${data.namaTahunAjaran}.`
}

/** Tiga angka kartu HP: tab harian menampilkan Hadir, Izin/Sakit, Alfa; semester: Hadir, Terlambat, Alfa (jam). */
function itemHp(r: RingkasanPeriode, semester: boolean): ItemRingkasan[] {
  const hadir: ItemRingkasan = { label: 'Hadir', nilai: teksPersen(r.persenHadir), warna: 'biasa' }
  if (semester) {
    return [hadir, { label: 'Terlambat', nilai: String(r.terlambat), warna: 'biasa' }, { label: 'Alfa (jam)', nilai: String(r.alfaSesi), warna: 'biasa' }]
  }
  return [hadir, { label: 'Izin/Sakit', nilai: String(r.izin + r.sakit), warna: 'biasa' }, { label: 'Alfa', nilai: String(r.alfaSesi), warna: 'biasa' }]
}

export default function KehadiranPresensi() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const [params, setParams] = useSearchParams()
  const tabUrl = params.get('periode')
  const tab: Tab = tabUrl === 'bulan' || tabUrl === 'semester' ? tabUrl : 'minggu'
  const bulanUrl = params.get('bulan') ?? ''
  const bulanBerjalan = tanggalHariIni().slice(0, 7)
  const bulan = POLA_BULAN.test(bulanUrl) ? bulanUrl : bulanBerjalan

  const [harian, setHarian] = useState<KehadiranHarian | null>(null)
  const [semester, setSemester] = useState<KehadiranSemester | null>(null)
  const [error, setError] = useState('')

  // Data lama dikosongkan saat anak/tab/bulan berganti agar tidak tampil sebagai data baru.
  useEffect(() => {
    setHarian(null)
    setSemester(null)
    setError('')
  }, [idMurid, tab, bulan])

  const muat = useCallback(async () => {
    if (idMurid === null) return
    try {
      if (tab === 'semester') setSemester(await ambilKehadiranSemester(idMurid))
      else setHarian(await ambilKehadiranHarian(idMurid, tab === 'minggu' ? 'MINGGU' : 'BULAN', bulan))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data kehadiran.'))
    }
  }, [idMurid, tab, bulan])

  usePolling(muat, INTERVAL_POLLING_MS, idMurid !== null)

  function pilihTab(baru: Tab) {
    setParams(baru === 'minggu' ? {} : { periode: baru })
  }

  function lihatBulan(b: string) {
    setParams(b === bulanBerjalan ? { periode: 'bulan' } : { periode: 'bulan', bulan: b })
  }

  if (!anak) return <MenungguAnak />

  const bulanLain = tab === 'bulan' && bulan !== bulanBerjalan
  let subjudul = 'Kehadiran pekan ini (Senin–Jumat) per jam pelajaran.'
  if (tab === 'bulan') subjudul = `Kehadiran setiap hari sekolah ${bulanLain ? namaBulan(bulan) : 'bulan ini'} per jam pelajaran.`
  if (tab === 'semester') subjudul = labelSemester(semester)

  const ringkasan = tab === 'semester' ? semester?.ringkasan : harian?.ringkasan

  return (
    <>
      <PageHeader judul="Kehadiran" subjudul={subjudul} aksi={<PemilihAnak />} />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <TabPeriode tab={tab} labelBulan={bulanLain ? namaBulan(bulan, 'short') : null} onPilih={pilihTab} />

      {ringkasan && <KartuRingkasanHp item={itemHp(ringkasan, tab === 'semester')} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <div className="hidden flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3 md:flex">
          <TabPeriode tab={tab} labelBulan={bulanLain ? namaBulan(bulan, 'short') : null} onPilih={pilihTab} layarLebar />
          {tab !== 'semester' && <LegendaStatus tampilkanBelumBerlangsung={tab === 'minggu'} />}
        </div>

        {tab !== 'semester' && !harian && !error && <MemuatTabel />}
        {tab !== 'semester' && harian && (
          <>
            {/* Pekan dibaca Senin → Jumat; bulan dibaca dari hari terbaru. */}
            <TabelHarian data={harian} hari={tab === 'bulan' ? [...harian.hari].reverse() : harian.hari} />
            <BarisRingkasan {...judulRingkasanHarian(harian, bulan)} item={itemRingkasan(harian.ringkasan)} />
          </>
        )}

        {tab === 'semester' && !semester && !error && <MemuatTabel />}
        {tab === 'semester' && semester && (
          <>
            <TabelSemester bulan={semester.bulan} onLihatBulan={lihatBulan} />
            <BarisRingkasan
              judul={rentangSingkat(semester.dari, semester.sampai)}
              keterangan={`${semester.ringkasan.hariEfektif} hari sekolah sejauh ini`}
              item={itemRingkasan(semester.ringkasan)}
            />
          </>
        )}
      </Kartu>

      {tab !== 'semester' && <LegendaStatus tampilkanBelumBerlangsung={tab === 'minggu'} className="mt-3 px-1 md:hidden" />}
    </>
  )
}

/** Judul & keterangan baris ringkasan bawah tabel harian. */
function judulRingkasanHarian(data: KehadiranHarian, bulan: string) {
  if (data.periode === 'MINGGU') {
    const rentang = rentangSingkat(data.dari, data.sampai)
    const berjalan = data.hari.filter((h) => h.berlangsung).length
    return {
      judul: data.pekanKe ? `Pekan ke-${data.pekanKe} · ${rentang}` : rentang,
      keterangan: `${berjalan} dari ${data.hari.length} hari sudah berjalan`,
    }
  }
  return { judul: namaBulan(bulan), keterangan: `${data.ringkasan.hariEfektif} hari sekolah` }
}

type PropsTab = { tab: Tab; labelBulan: string | null; onPilih: (tab: Tab) => void; layarLebar?: boolean }

/**
 * Tombol bersegmen Minggu / Bulan / Semester. Versi HP selebar layar di atas kartu,
 * versi layar lebar di kepala kartu. `labelBulan` menggantikan "Bulan ini" saat bulan lain dibuka.
 */
function TabPeriode({ tab, labelBulan, onPilih, layarLebar = false }: PropsTab) {
  return (
    <div
      role="tablist"
      aria-label="Periode kehadiran"
      className={cn('gap-1 rounded-[10px] bg-muted p-1', layarLebar ? 'inline-flex' : 'mb-3 grid grid-cols-3 md:hidden')}
    >
      {TAB.map((t) => {
        const aktif = t.nilai === tab
        const label = t.nilai === 'bulan' && labelBulan ? labelBulan : layarLebar ? t.label : t.labelHp
        return (
          <button
            key={t.nilai}
            type="button"
            role="tab"
            aria-selected={aktif}
            onClick={() => onPilih(t.nilai)}
            className={cn(
              'h-8 rounded-lg px-3 text-sm transition-colors',
              aktif ? 'bg-card font-semibold shadow-xs' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

function MemuatTabel() {
  return (
    <div className="space-y-3 p-5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-9" />
      ))}
    </div>
  )
}
