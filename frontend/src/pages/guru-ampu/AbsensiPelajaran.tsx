import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, CalendarDays, ChevronRight, Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/api'
import { formatTanggalPanjang, formatWaktuRelatif } from '@/lib/format'
import { ambilAbsensi, simpanAbsensi, type AbsensiSesi, type StatusPresensi } from '@/services/guruAmpuService'
import { BarRekapTerkini } from './absensi/BarRekapTerkini'
import { KartuKelasSesi } from './absensi/KartuKelasSesi'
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

  const tampilkan = useCallback((hasil: AbsensiSesi) => {
    setData(hasil)
    setStatus(statusAwal(hasil))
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

  return (
    <>
      <KepalaHalaman tanggal={data.sesi.tanggal} pekanKe={data.pekanKe} />
      <KartuKelasSesi sesi={data.sesi} jumlahSiswa={data.murid.length} terkunci={terkunci} />

      {terkunci && (
        // TODO(desain): batas waktu ubah absensi belum final (Pertanyaan Terbuka #17).
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-badge-peringatan p-3 text-sm text-badge-peringatan-foreground">
          <Lock className="size-4 shrink-0" />
          Absensi ini terkunci karena tanggal sesinya sudah lewat. Data hanya dapat dilihat.
        </p>
      )}

      <BarRekapTerkini jumlah={hitungPerStatus(status)} total={data.murid.length} terkunci={terkunci} onTandaiSemuaHadir={tandaiSemuaHadir} />

      <section className="mb-6 rounded-xl bg-card shadow-sm">
        <TabelPresensi murid={data.murid} status={status} onUbahStatus={ubahStatus} terkunci={terkunci} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs text-muted-foreground">
          <span>
            Menampilkan {data.murid.length} siswa kelas {data.sesi.kelas.nama}
            {jumlahBelumDiisi > 0 && !terkunci && <span className="ml-1 font-medium text-destructive">• {jumlahBelumDiisi} belum diisi</span>}
          </span>
          {data.waktuSubmit && <span>Terakhir disimpan: {formatWaktuRelatif(data.waktuSubmit)}</span>}
        </div>
      </section>

      {/* Kedua tombol selalu satu baris (Simpan di kanan). Di HP tombol Kembali mengisi sisa lebar dan teksnya boleh dua baris. */}
      <div className="flex justify-between gap-3">
        <Button variant="outline" className="h-auto min-h-12 min-w-0 flex-1 bg-card px-3 leading-tight whitespace-normal sm:flex-none sm:px-5" onClick={() => navigate('/guru/jadwal')}>
          <ArrowLeft className="size-4" />
          Kembali ke Jadwal
        </Button>
        {!terkunci && (
          <Button className="h-12 shrink-0 px-4 sm:px-8 sm:text-base" disabled={menyimpan} onClick={() => void simpan()}>
            {menyimpan && <Loader2 className="size-4 animate-spin" />}
            Simpan Absensi
          </Button>
        )}
      </div>
    </>
  )
}

function KepalaHalaman({ tanggal, pekanKe }: { tanggal: string; pekanKe: number | null }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <nav aria-label="Breadcrumb" className="mb-1.5 flex items-center gap-1 text-xs text-muted-foreground">
          <Link to="/guru/jadwal" className="hover:text-foreground hover:underline">
            Jadwal Mengajar
          </Link>
          <ChevronRight className="size-3" />
          <span className="font-semibold text-primary">Input Presensi Sesi</span>
        </nav>
        <h1 className="text-2xl font-semibold md:text-3xl">Absensi Pelajaran</h1>
        {/* TODO(desain): mockup menyebut "jurnal kegiatan belajar mengajar", tetapi belum ada isiannya (Pertanyaan Terbuka #20). */}
        <p className="mt-1 text-sm text-muted-foreground md:text-base">Pengisian daftar presensi siswa per sesi mata pelajaran.</p>
      </div>
      <div className="flex items-center gap-3 rounded-lg bg-card px-4 py-2 shadow-sm">
        <CalendarDays className="size-5 text-primary" />
        <div className="leading-tight">
          <p className="text-sm font-medium">{formatTanggalPanjang(`${tanggal}T00:00:00+07:00`)}</p>
          {pekanKe && <p className="text-xs text-muted-foreground">Pekan Akademik Ke-{pekanKe}</p>}
        </div>
      </div>
    </div>
  )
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
