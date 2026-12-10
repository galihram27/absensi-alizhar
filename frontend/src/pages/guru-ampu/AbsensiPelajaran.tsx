import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, ChevronLeft, Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/api'
import { formatWaktuRelatif } from '@/lib/format'
import { formatTanggalBerhari } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import { ambilAbsensi, simpanAbsensi, type AbsensiSesi, type StatusPresensi } from '@/services/guruAmpuService'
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

/**
 * Pesan sukses dibuat menonjol (tengah atas, lebih besar, tampil lebih lama, berisi rekap) karena toast kecil
 * di pojok kanan mudah terlewat setelah guru menekan Simpan.
 * TODO(desain): tampilan pesan sukses absensi tidak ada di mockup.
 */
function tampilkanPesanTersimpan(sesi: AbsensiSesi['sesi'], rekap: Record<StatusPresensi, number>) {
  toast.success(`Absensi kelas ${sesi.kelas.nama} berhasil disimpan`, {
    description: `${sesi.mapel.nama} · Hadir ${rekap.HADIR} · Izin ${rekap.IZIN} · Sakit ${rekap.SAKIT} · Alfa ${rekap.ALFA}`,
    position: 'top-center',
    duration: 6000,
    classNames: {
      toast: '!gap-3 !border-primary !bg-primary !p-5 !text-primary-foreground !shadow-xl',
      title: '!text-base !font-semibold',
      description: '!text-sm !text-primary-foreground/90',
      icon: '!size-6 [&>svg]:!size-6',
    },
  })
}

export default function AbsensiPelajaran() {
  const { idJadwal } = useParams()
  const [searchParams] = useSearchParams()
  const tanggal = searchParams.get('tanggal') ?? undefined
  const navigate = useNavigate()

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

  return (
    <>
      <nav aria-label="Kembali" className="mb-2">
        <Link to="/guru/jadwal" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <ChevronLeft className="size-3.5" />
          Jadwal mengajar
        </Link>
      </nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight md:text-2xl">
            Absensi Kelas {sesi.kelas.nama}
            {terkunci && <Lock className="size-4 text-muted-foreground" aria-label="Terkunci" />}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {sesi.mapel.nama} · Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai} ({sesi.jamMulai}–{sesi.jamSelesai}) · {formatTanggalBerhari(sesi.tanggal)} · {sesi.ruang.nama}
          </p>
        </div>
        {!terkunci && (
          <Button variant="outline" className="h-10 rounded-[10px] bg-card" onClick={tandaiSemuaHadir}>
            Tandai semua hadir
          </Button>
        )}
      </div>

      {terkunci && (
        // TODO(desain): batas waktu ubah absensi belum final (Pertanyaan Terbuka #17).
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-badge-peringatan p-3 text-sm text-badge-peringatan-foreground">
          <Lock className="size-4 shrink-0" />
          Absensi ini terkunci karena tanggal sesinya sudah lewat. Data hanya dapat dilihat.
        </p>
      )}

      <Kartu tanpaPadding className="mb-20 overflow-hidden md:mb-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="flex flex-wrap gap-2">
            <ChipJumlah jumlah={jumlah.HADIR} label="Hadir" kelas="bg-status-hadir/10 text-status-hadir-foreground" />
            <ChipJumlah jumlah={jumlah.IZIN} label="Izin" kelas="bg-status-izin/12 text-status-izin-foreground" />
            <ChipJumlah jumlah={jumlah.SAKIT} label="Sakit" kelas="bg-status-sakit/10 text-status-sakit-foreground" />
            <ChipJumlah jumlah={jumlah.ALFA} label="Alfa" kelas="bg-status-alfa/10 text-status-alfa-foreground" />
          </div>
          <KeteranganSimpan terkunci={terkunci} adaPerubahan={adaPerubahan} waktuSubmit={data.waktuSubmit} jumlahBelumDiisi={jumlahBelumDiisi} />
        </div>

        <TabelPresensi murid={data.murid} status={status} onUbahStatus={ubahStatus} terkunci={terkunci} />

        {/* Kaki kartu (layar lebar); di HP tombol pindah ke bar bawah yang menempel. */}
        <div className="hidden items-center justify-between gap-3 border-t border-border px-5 py-3 md:flex">
          <span className="text-[13px] text-muted-foreground">{data.murid.length} siswa</span>
          {!terkunci && (
            <div className="flex gap-2.5">
              <Button variant="outline" className="h-10 rounded-[10px] bg-card" onClick={() => navigate('/guru/jadwal')}>
                Batal
              </Button>
              <TombolSimpan menyimpan={menyimpan} onSimpan={() => void simpan()} />
            </div>
          )}
        </div>
      </Kartu>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <Button variant="outline" className="h-12 rounded-xl bg-card px-4" onClick={() => navigate('/guru/jadwal')}>
          <ChevronLeft className="size-4" />
          Kembali
        </Button>
        {!terkunci && <TombolSimpan menyimpan={menyimpan} onSimpan={() => void simpan()} className="h-12 flex-1 rounded-xl" />}
      </div>
    </>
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

function ChipJumlah({ jumlah, label, kelas }: { jumlah: number; label: string; kelas: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', kelas)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {jumlah} {label}
    </span>
  )
}

type PropsKeterangan = { terkunci: boolean; adaPerubahan: boolean; waktuSubmit: string | null; jumlahBelumDiisi: number }

/** Teks kecil di kanan: masih ada yang kosong / belum disimpan / kapan terakhir disimpan. */
function KeteranganSimpan({ terkunci, adaPerubahan, waktuSubmit, jumlahBelumDiisi }: PropsKeterangan) {
  if (!terkunci && jumlahBelumDiisi > 0) return <span className="text-xs font-medium text-destructive">{jumlahBelumDiisi} siswa belum diisi</span>
  if (!terkunci && adaPerubahan) return <span className="text-xs text-muted-foreground">Belum disimpan</span>
  if (waktuSubmit) return <span className="text-xs text-muted-foreground">Tersimpan {formatWaktuRelatif(waktuSubmit)}</span>
  return <span className="text-xs text-muted-foreground">Belum disimpan</span>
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
