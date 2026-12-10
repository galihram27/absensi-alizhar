import { Link } from 'react-router'
import { CircleCheck, ClipboardCheck, FileText } from 'lucide-react'
import { LABEL_JENIS_IZIN } from '@/components/bersama/izin/izin'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import type { DashboardGuru } from '@/services/guruAmpuService'
import type { PengajuanIzin } from '@/services/izinService'

type Props = {
  /** null = masih memuat. */
  belumDiisi: DashboardGuru['absensiBelumDiisi'] | null
  hariIni: string
  /** Pengajuan izin yang menunggu verifikasi (khusus wali kelas). */
  izinMenunggu: PengajuanIzin[]
}

/** Kartu "Perlu tindakan": absensi yang belum diisi dan izin yang menunggu verifikasi. */
export function KartuPerluTindakan({ belumDiisi, hariIni, izinMenunggu }: Props) {
  const kosong = belumDiisi !== null && belumDiisi.length === 0 && izinMenunggu.length === 0
  return (
    <Kartu tanpaPadding className="h-fit overflow-hidden">
      <KepalaKartu judul="Perlu tindakan" />
      {belumDiisi === null && <Skeleton className="m-5 h-12" />}
      {kosong && (
        <p className="flex items-center gap-2 px-5 py-6 text-sm text-muted-foreground">
          <CircleCheck className="size-4 text-status-hadir" />
          Tidak ada yang perlu ditindaklanjuti.
        </p>
      )}
      <ul className="divide-y divide-border">
        {izinMenunggu.map((izin) => (
          <Item
            key={`izin-${izin.id}`}
            ikon={<FileText className="size-4" />}
            judul={`${LABEL_JENIS_IZIN[izin.jenis]} · ${izin.murid.nama}`}
            keterangan={`${izin.murid.kelas} · ${izin.jumlahHari} hari`}
            ke="/guru/verifikasi-izin"
            labelAksi="Tinjau"
          />
        ))}
        {belumDiisi?.map((sesi) => (
          <Item
            key={`sesi-${sesi.idJadwal}`}
            ikon={<ClipboardCheck className="size-4" />}
            judul={`Absensi ${sesi.namaKelas} belum diisi`}
            keterangan={`Sesi ke-${sesi.sesiKe} hari ini`}
            ke={`/guru/absensi/${sesi.idJadwal}?tanggal=${hariIni}`}
            labelAksi="Isi"
          />
        ))}
      </ul>
    </Kartu>
  )
}

type PropsItem = { ikon: React.ReactNode; judul: string; keterangan: string; ke: string; labelAksi: string }

function Item({ ikon, judul, keterangan, ke, labelAksi }: PropsItem) {
  return (
    <li className="flex items-start gap-3 px-5 py-3.5 text-sm">
      <span className="mt-0.5 text-muted-foreground">{ikon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{judul}</p>
        <p className="text-xs text-muted-foreground">{keterangan}</p>
      </div>
      <Link to={ke} className="text-xs font-semibold text-primary hover:underline">
        {labelAksi}
      </Link>
    </li>
  )
}
