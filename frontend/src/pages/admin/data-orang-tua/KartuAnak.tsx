import type { ReactNode } from 'react'
import { GraduationCap, Hash, UserRound } from 'lucide-react'
import { inisial, LABEL_JENIS_KELAMIN } from '@/lib/format'
import { cn } from '@/lib/utils'

export type DataKartuAnak = {
  nama: string
  nis: string
  kelas: string
  waliKelas: string | null
  jenisKelamin: 'LAKI_LAKI' | 'PEREMPUAN' | null
  aktif?: boolean
}

type Props = {
  anak: DataKartuAnak
  /** Bagian bawah kartu: pilihan/label hubungan. */
  hubungan?: ReactNode
  /** Tombol di kanan atas (Hapus pilihan / Lepas). */
  aksi?: ReactNode
  /** Kartu yang baru dipilih & belum disimpan diberi garis putus-putus. */
  belumDisimpan?: boolean
}

/** Kartu informasi lengkap seorang siswa di form orang tua. */
export function KartuAnak({ anak, hubungan, aksi, belumDisimpan }: Props) {
  const jenisKelamin = anak.jenisKelamin ? LABEL_JENIS_KELAMIN[anak.jenisKelamin] : 'Jenis kelamin -'

  return (
    <div
      className={cn(
        'rounded-xl border bg-card p-4',
        belumDisimpan ? 'border-dashed border-primary/60 bg-badge-aktif/30' : 'border-border',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-badge-aktif text-sm font-semibold text-badge-aktif-foreground">
          {inisial(anak.nama)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{anak.nama}</p>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">Kelas {anak.kelas}</span>
            {anak.aktif === false && (
              <span className="rounded-md bg-badge-nonaktif px-2 py-0.5 text-xs font-medium text-badge-nonaktif-foreground">Nonaktif</span>
            )}
          </div>

          {/* Satu kolom: NIS, jenis kelamin, wali kelas tersusun ke bawah dengan ikon sejajar. */}
          <dl className="mt-2 space-y-1 text-xs text-muted-foreground">
            <BarisInfo ikon={<Hash className="size-3.5" />} label="NIS" nilai={`NIS ${anak.nis}`} />
            <BarisInfo ikon={<UserRound className="size-3.5" />} label="Jenis kelamin" nilai={jenisKelamin} />
            <BarisInfo ikon={<GraduationCap className="size-3.5" />} label="Wali kelas" nilai={`Wali kelas: ${anak.waliKelas ?? '-'}`} />
          </dl>
        </div>

        {aksi && <div className="shrink-0">{aksi}</div>}
      </div>

      {hubungan && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
          <span className="text-muted-foreground">Hubungan dengan anak</span>
          {hubungan}
        </div>
      )}
    </div>
  )
}

function BarisInfo({ ikon, label, nilai }: { ikon: ReactNode; label: string; nilai: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex w-4 shrink-0 justify-center" aria-hidden="true">
        {ikon}
      </span>
      <dt className="sr-only">{label}</dt>
      <dd className="truncate">{nilai}</dd>
    </div>
  )
}

/** Label hubungan yang sudah tersimpan (Ayah/Ibu/Wali), tampil sebagai chip. */
export function ChipHubungan({ label }: { label: string }) {
  return <span className="rounded-full bg-badge-aktif px-3 py-1 text-xs font-semibold text-badge-aktif-foreground">{label}</span>
}
