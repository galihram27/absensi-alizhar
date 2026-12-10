import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Download, Loader2, RefreshCw, UserCog } from 'lucide-react'
import { toast } from 'sonner'
import { KepalaKartu, Kartu } from '@/components/bersama/Kartu'
import { getErrorMessage } from '@/lib/api'
import { awalBulanIni, tanggalHariIni } from '@/lib/tanggal'
import { unduh } from '@/services/laporanService'

const KELAS_BARIS = 'flex min-h-12 w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors hover:bg-muted/60'

/** Kartu "Pintasan": tiga tindakan admin yang paling sering dipakai. */
export function KartuPintasan() {
  return (
    <Kartu tanpaPadding className="h-fit overflow-hidden">
      <KepalaKartu judul="Pintasan" />
      <div className="divide-y divide-border">
        <Link to="/admin/data?sinkron=1" className={KELAS_BARIS}>
          <IsiBaris ikon={<RefreshCw className="size-4" />} label="Sinkronisasi data sekolah" />
        </Link>
        <Link to="/admin/akun" className={KELAS_BARIS}>
          <IsiBaris ikon={<UserCog className="size-4" />} label="Kelola akun pengguna" />
        </Link>
        <TombolUnduhLaporanBulanan />
      </div>
    </Kartu>
  )
}

function IsiBaris({ ikon, label }: { ikon: ReactNode; label: string }) {
  return (
    <>
      <span className="text-muted-foreground">{ikon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </>
  )
}

/** Langsung mengunduh PDF rekap kehadiran per rombel dari tanggal 1 bulan ini sampai hari ini. */
function TombolUnduhLaporanBulanan() {
  const [mengunduh, setMengunduh] = useState(false)

  async function unduhPdf() {
    setMengunduh(true)
    try {
      await unduh('kehadiran', { dari: awalBulanIni(), sampai: tanggalHariIni() }, 'pdf')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh laporan bulanan.'))
    } finally {
      setMengunduh(false)
    }
  }

  const ikon = mengunduh ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />
  return (
    <button type="button" onClick={() => void unduhPdf()} disabled={mengunduh} className={`${KELAS_BARIS} disabled:opacity-60`}>
      <IsiBaris ikon={ikon} label="Unduh laporan bulanan" />
    </button>
  )
}
