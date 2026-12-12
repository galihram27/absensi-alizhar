import { useEffect, useId, useState } from 'react'
import { Info, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { formatJam } from '@/lib/format'
import { cn } from '@/lib/utils'
import { cariMurid, catatKeterlambatan, type HasilCariMurid } from '@/services/guruPiketService'

const JEDA_KETIK_MS = 300
const MINIMAL_HURUF = 2

type Props = {
  sekarang: Date
  batasMasuk: string
  durasiMenit: number
  /** null = boleh mencatat; selain itu alasan tombol dinonaktifkan. */
  alasanTidakBoleh: string | null
  onTersimpan: () => void
}

/** "07:22" → 442 */
function keMenit(jam: string): number {
  const [jamKe, menit] = jam.split(':').map(Number)
  return (jamKe ?? 0) * 60 + (menit ?? 0)
}

/** 22 → "22 menit"; 75 → "1 jam 15 menit" */
function formatDurasi(menit: number): string {
  if (menit < 60) return `${menit} menit`
  return `${Math.floor(menit / 60)} jam ${menit % 60} menit`
}

/**
 * Form "Siswa terlambat": cari siswa → simpan → pembinaan dimulai.
 * Jam tiba tidak bisa diubah karena server mencatat jam saat tombol simpan ditekan.
 */
export function FormCatat({ sekarang, batasMasuk, durasiMenit, alasanTidakBoleh, onTersimpan }: Props) {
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

  async function simpan() {
    if (!terpilih) return
    setMenyimpan(true)
    try {
      await catatKeterlambatan(terpilih.idMurid, catatan)
      toast.success(`${terpilih.nama} dicatat terlambat. Pembinaan dimulai.`)
      setTerpilih(null)
      setKataKunci('')
      setCatatan('')
      onTersimpan()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mencatat keterlambatan.'))
    } finally {
      setMenyimpan(false)
    }
  }

  const jamTiba = formatJam(sekarang)
  const menitTerlambat = Math.max(0, keMenit(jamTiba) - keMenit(batasMasuk))
  const sudahTercatat = terpilih?.tercatatHariIniPukul != null
  const bisaSimpan = terpilih !== null && !sudahTercatat && alasanTidakBoleh === null && !menyimpan

  return (
    // Tanpa overflow-hidden: daftar saran nama siswa melayang keluar batas kartu dan tidak boleh terpotong.
    <Kartu tanpaPadding>
      <KepalaKartu judul="Siswa terlambat" />
      <div className="space-y-4 p-5">
        <div className="relative space-y-1.5">
          <Label htmlFor={`${id}-nama`}>Nama siswa</Label>
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={`${id}-nama`}
              value={kataKunci}
              onChange={(e) => {
                setKataKunci(e.target.value)
                setTerpilih(null)
              }}
              placeholder="Ketik nama atau NIS siswa"
              autoComplete="off"
              className={cn('h-11 rounded-[10px] bg-card pl-9', terpilih ? 'pr-32' : 'pr-9')}
            />
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
              {mencari && <Loader2 className="size-4 animate-spin" />}
              {terpilih && `${terpilih.kelas}, NIS ${terpilih.nis}`}
            </span>
          </div>
          {hasil.length > 0 && <DaftarSaran hasil={hasil} onPilih={pilih} />}
          {!mencari && !terpilih && kataKunci.trim().length >= MINIMAL_HURUF && hasil.length === 0 && (
            <p className="text-xs text-muted-foreground">Siswa aktif tidak ditemukan.</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-jam`}>Jam tiba</Label>
            <div id={`${id}-jam`} className="flex h-11 items-center justify-between rounded-[10px] border border-input px-3 text-sm tabular-nums">
              {jamTiba}
              {/* Di HP kolom "Terlambat" disembunyikan dan isinya pindah ke sini. */}
              <span className="text-xs text-muted-foreground sm:hidden">terlambat {formatDurasi(menitTerlambat)}</span>
            </div>
          </div>
          <div className="hidden space-y-1.5 sm:block">
            <Label htmlFor={`${id}-terlambat`}>Terlambat</Label>
            <div id={`${id}-terlambat`} className="flex h-11 items-center rounded-[10px] border border-input px-3 text-sm">
              {formatDurasi(menitTerlambat)}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${id}-alasan`}>
            Alasan <span className="font-normal text-muted-foreground">(opsional)</span>
          </Label>
          <textarea
            id={`${id}-alasan`}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="mis. ban motor bocor"
            className="w-full resize-none rounded-[10px] border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>

        <Pemberitahuan murid={terpilih} alasanTidakBoleh={alasanTidakBoleh} />

        <Button className="h-11 w-full rounded-[10px]" disabled={!bisaSimpan} onClick={() => void simpan()}>
          {menyimpan && <Loader2 className="size-4 animate-spin" />}
          Simpan &amp; mulai pembinaan<span className="hidden sm:inline"> ({durasiMenit} menit)</span>
        </Button>
      </div>
    </Kartu>
  )
}

function DaftarSaran({ hasil, onPilih }: { hasil: HasilCariMurid[]; onPilih: (m: HasilCariMurid) => void }) {
  return (
    <ul role="listbox" aria-label="Hasil pencarian siswa" className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-[10px] border border-border bg-card shadow-lg">
      {hasil.map((m) => (
        <li key={m.idMurid} role="option" aria-selected={false}>
          <button type="button" onClick={() => onPilih(m)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted">
            <span className="min-w-0">
              <span className="block truncate font-medium">{m.nama}</span>
              <span className="text-xs text-muted-foreground">NIS {m.nis}</span>
            </span>
            <span className="shrink-0 text-right text-xs text-muted-foreground">
              {m.tercatatHariIniPukul && <span className="block text-status-alfa">Sudah tercatat {m.tercatatHariIniPukul}</span>}
              Kelas {m.kelas}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Kotak info di atas tombol simpan: tindak lanjut yang akan terjadi, atau alasan tidak bisa mencatat. */
function Pemberitahuan({ murid, alasanTidakBoleh }: { murid: HasilCariMurid | null; alasanTidakBoleh: string | null }) {
  let pesan: string | null = null
  let bahaya = false

  if (alasanTidakBoleh) {
    pesan = alasanTidakBoleh
    bahaya = true
  } else if (murid?.tercatatHariIniPukul) {
    pesan = `${murid.nama} sudah tercatat terlambat hari ini pukul ${murid.tercatatHariIniPukul}.`
    bahaya = true
  } else if (murid?.tindakLanjutJikaDicatat === 'ARAHAN_BK') {
    pesan = `Ini keterlambatan ke-${murid.akumulasiBulanIni + 1} bulan ini. Siswa akan diarahkan ke BK.`
  } else if (murid?.tindakLanjutJikaDicatat === 'PANGGILAN_ORTU') {
    pesan = `Ini keterlambatan ke-${murid.akumulasiBulanIni + 1} bulan ini. Orang tua siswa akan dipanggil.`
    bahaya = true
  }

  if (!pesan) return null
  return (
    <p
      className={cn(
        'flex gap-2 rounded-[10px] border p-3 text-sm',
        bahaya ? 'border-status-alfa/30 bg-status-alfa/5 text-status-alfa' : 'border-status-izin/30 bg-status-izin/8 text-status-izin-foreground',
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0" />
      {pesan}
    </p>
  )
}
