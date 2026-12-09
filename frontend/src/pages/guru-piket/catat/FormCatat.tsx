import { useEffect, useId, useState } from 'react'
import { Clock, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { formatJam } from '@/lib/format'
import { cn } from '@/lib/utils'
import { cariMurid, catatKeterlambatan, type HasilCariMurid, type TindakLanjut } from '@/services/guruPiketService'
import { ChipKelas } from '../bersama/ChipPiket'

const JEDA_KETIK_MS = 300
const MINIMAL_HURUF = 2

type Props = {
  sekarang: Date
  durasiMenit: number
  /** null = boleh mencatat; selain itu alasan tombol dinonaktifkan. */
  alasanTidakBoleh: string | null
  onTersimpan: () => void
}

/** "Form Input Keterlambatan Cepat": cari siswa → kelas terisi otomatis → simpan & mulai timer. */
export function FormCatat({ sekarang, durasiMenit, alasanTidakBoleh, onTersimpan }: Props) {
  const id = useId()
  const [kataKunci, setKataKunci] = useState('')
  const [hasil, setHasil] = useState<HasilCariMurid[]>([])
  const [mencari, setMencari] = useState(false)
  const [terpilih, setTerpilih] = useState<HasilCariMurid | null>(null)
  const [catatan, setCatatan] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  // Cari setelah guru berhenti mengetik sebentar, agar tidak memanggil API di setiap huruf.
  useEffect(() => {
    if (terpilih || kataKunci.trim().length < MINIMAL_HURUF) {
      setHasil([])
      return
    }
    let aktif = true
    const idJeda = window.setTimeout(() => {
      setMencari(true)
      cariMurid(kataKunci.trim())
        .then((data) => aktif && setHasil(data))
        .catch(() => aktif && setHasil([]))
        .finally(() => aktif && setMencari(false))
    }, JEDA_KETIK_MS)
    return () => {
      aktif = false
      window.clearTimeout(idJeda)
    }
  }, [kataKunci, terpilih])

  function pilih(murid: HasilCariMurid) {
    setTerpilih(murid)
    setKataKunci(murid.nama)
    setHasil([])
  }

  function reset() {
    setTerpilih(null)
    setKataKunci('')
    setCatatan('')
  }

  async function simpan() {
    if (!terpilih) return
    setMenyimpan(true)
    try {
      await catatKeterlambatan(terpilih.idMurid, catatan)
      toast.success(`${terpilih.nama} dicatat terlambat. Timer pembinaan dimulai.`)
      reset()
      onTersimpan()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mencatat keterlambatan.'))
    } finally {
      setMenyimpan(false)
    }
  }

  const sudahTercatat = terpilih?.tercatatHariIniPukul != null
  const bisaSimpan = terpilih !== null && !sudahTercatat && alasanTidakBoleh === null && !menyimpan

  // TODO(desain): di mockup tombol simpan menempel di dasar kartu yang setinggi kartu Antrean. Saat antrean panjang,
  // tombol jadi jauh di bawah dan sulit ditemukan, jadi kartu ini dibuat setinggi isinya (self-start),
  // tombol diletakkan tepat setelah isian, lalu status tindak lanjut dan info timer pembinaan di bawahnya.
  return (
    <section className="flex flex-col self-start rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-lg font-semibold">Form Input Keterlambatan Cepat</h2>
          <p className="text-xs text-muted-foreground">Ketik nama atau NIS siswa untuk memuat kelas &amp; akumulasi bulan ini</p>
        </div>
        <button type="button" onClick={reset} className="text-sm font-medium text-primary hover:underline">
          Reset Form
        </button>
      </div>

      <div className="space-y-4">
        <div className="relative space-y-1.5">
          <Label htmlFor={`${id}-nama`}>
            Nama Siswa SMP <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id={`${id}-nama`}
              value={kataKunci}
              onChange={(e) => {
                setKataKunci(e.target.value)
                setTerpilih(null)
              }}
              placeholder="Ketik nama atau NIS siswa…"
              autoComplete="off"
              className="h-11 w-full rounded-xl border bg-muted pr-10 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {mencari && <Loader2 className="absolute top-1/2 right-3.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
          </div>
          {hasil.length > 0 && <DaftarSaran hasil={hasil} onPilih={pilih} />}
          {!mencari && !terpilih && kataKunci.trim().length >= MINIMAL_HURUF && hasil.length === 0 && (
            <p className="text-xs text-muted-foreground">Siswa aktif tidak ditemukan.</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Kelas</Label>
            <div className="flex h-11 items-center justify-between rounded-xl border bg-muted px-4 text-sm">
              <span className={cn(!terpilih && 'text-muted-foreground')}>{terpilih ? `Kelas ${terpilih.kelas}` : 'Terisi otomatis'}</span>
              <span className="text-xs text-muted-foreground">Terkunci</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Timestamp</Label>
            <div className="flex h-11 items-center rounded-xl border bg-card px-4 text-sm font-semibold tabular-nums">{formatJam(sekarang)} WIB</div>
          </div>
        </div>

        <div className="space-y-1.5">
          {/* TODO(desain): kolom catatan tidak ada di mockup; disediakan karena tersimpan di data keterlambatan. */}
          <Label htmlFor={`${id}-catatan`}>Catatan (opsional)</Label>
          <input
            id={`${id}-catatan`}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            maxLength={500}
            placeholder="Mis. terjebak macet"
            className="h-11 w-full rounded-xl border bg-card px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {alasanTidakBoleh && <p className="mt-4 text-sm text-destructive">{alasanTidakBoleh}</p>}
      <button
        type="button"
        disabled={!bisaSimpan}
        onClick={() => void simpan()}
        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {menyimpan ? <Loader2 className="size-4 animate-spin" /> : <Clock className="size-4" />}
        Simpan &amp; Mulai Timer ({durasiMenit}m)
      </button>

      <div className="mt-4">
        <KartuTindakLanjut murid={terpilih} />
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-xl border border-accent-purple/40 bg-badge-admin/60 p-4">
        <span className="size-3 shrink-0 rounded-sm bg-primary" aria-hidden="true" />
        <div className="flex-1 text-sm">
          <p className="font-semibold">Pembinaan Baca Buku Perpustakaan ({durasiMenit} Menit)</p>
          <p className="text-xs text-muted-foreground">
            Timer langsung berjalan saat disimpan &amp; otomatis menjadi <strong>Pembinaan Selesai</strong> di 00:00.
          </p>
        </div>
        <span className="rounded-lg border bg-card px-3 py-1 font-bold text-badge-admin-foreground tabular-nums">
          {String(durasiMenit).padStart(2, '0')}:00
        </span>
      </div>
    </section>
  )
}

function DaftarSaran({ hasil, onPilih }: { hasil: HasilCariMurid[]; onPilih: (m: HasilCariMurid) => void }) {
  return (
    <ul role="listbox" aria-label="Hasil pencarian siswa" className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border bg-card shadow-lg">
      {hasil.map((m) => (
        <li key={m.idMurid} role="option" aria-selected={false}>
          <button type="button" onClick={() => onPilih(m)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted">
            <span className="min-w-0">
              <span className="block truncate font-medium">{m.nama}</span>
              <span className="text-xs text-muted-foreground">NIS: {m.nis}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {m.tercatatHariIniPukul && <span className="text-xs text-destructive">Sudah tercatat {m.tercatatHariIniPukul}</span>}
              <ChipKelas kelas={m.kelas} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

const TEKS_TINDAK_LANJUT: Record<TindakLanjut, string> = {
  ARAHAN_BK: 'diarahkan ke BK',
  PANGGILAN_ORTU: 'panggilan orang tua',
}

function KartuTindakLanjut({ murid }: { murid: HasilCariMurid | null }) {
  const tindakLanjut = murid?.tindakLanjutJikaDicatat ?? null

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border p-4 text-sm',
        tindakLanjut === 'PANGGILAN_ORTU' && 'border-status-alfa/30 bg-badge-bahaya',
        tindakLanjut === 'ARAHAN_BK' && 'border-status-sakit/40 bg-badge-peringatan',
        tindakLanjut === null && 'bg-muted',
      )}
    >
      <span className="mt-1 size-2.5 shrink-0 rounded-full bg-status-menunggu" aria-hidden="true" />
      <div>
        <p className="font-semibold">Status Tindak Lanjut Akumulasi</p>
        {!murid && (
          <p className="text-xs text-muted-foreground">Pilih siswa untuk melihat akumulasi keterlambatan bulan ini (≥ 3× arahan BK, ≥ 4× panggilan orang tua).</p>
        )}
        {murid?.tercatatHariIniPukul && (
          <p className="text-xs text-destructive">
            {murid.nama} sudah tercatat terlambat hari ini pukul {murid.tercatatHariIniPukul} WIB.
          </p>
        )}
        {murid && !murid.tercatatHariIniPukul && (
          <p className="text-xs">
            Terlambat <strong>{murid.akumulasiBulanIni}×</strong> bulan ini. Jika dicatat sekarang menjadi{' '}
            <strong>{murid.akumulasiBulanIni + 1}×</strong>
            {tindakLanjut ? (
              <>
                {' '}
                → <strong>{TEKS_TINDAK_LANJUT[tindakLanjut]}</strong>.
              </>
            ) : (
              ', belum perlu tindak lanjut.'
            )}
          </p>
        )}
      </div>
    </div>
  )
}
