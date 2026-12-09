import type { ReactNode } from 'react'
import { FileSearch } from 'lucide-react'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

type Props = {
  judul: string
  keterangan: string
  /** Chip di kanan judul, mis. "Total: 6 Rombel". */
  chip?: string
  kolom: { judul: string; rataKanan?: boolean }[]
  /** null = masih memuat pertama kali */
  hasil: { total: number; page: number; limit: number } | null
  jumlahBaris: number
  memuat: boolean
  error: string
  satuan: string
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
  /** Baris-baris <tr> tabel (layar lebar). */
  children: ReactNode
  /** Kartu-kartu <KartuLaporanHP> untuk layar HP. */
  kartuHP: ReactNode
}

/** Kartu tabel laporan: judul, tabel, keadaan memuat/kosong/error, dan paginasi. */
export function KerangkaTabelLaporan(props: Props) {
  const { hasil } = props

  return (
    <section className="rounded-xl bg-card p-5 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{props.judul}</h2>
          <p className="text-xs text-muted-foreground">{props.keterangan}</p>
        </div>
        {props.chip && <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{props.chip}</span>}
      </div>

      <IsiDaftar {...props} />

      {hasil && hasil.total > 0 && (
        <Pagination page={hasil.page} limit={hasil.limit} total={hasil.total} satuan={props.satuan} onGantiHalaman={props.onGantiHalaman} />
      )}
    </section>
  )
}

function IsiDaftar({ hasil, jumlahBaris, memuat, error, kolom, onCobaLagi, children, kartuHP }: Props) {
  if (error) {
    return (
      <KotakPesan>
        <p className="text-destructive">{error}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onCobaLagi}>
          Coba lagi
        </Button>
      </KotakPesan>
    )
  }

  if (memuat && !hasil) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  if (jumlahBaris === 0) {
    return (
      <KotakPesan>
        <FileSearch className="mx-auto mb-2 size-8 text-muted-foreground" />
        <p className="font-medium">Tidak ada data untuk filter ini</p>
        <p className="text-muted-foreground">Coba ubah rentang tanggal, kelas, atau kata kunci.</p>
      </KotakPesan>
    )
  }

  // Di HP tabel lebar harus digeser dan sebagian kolom tersembunyi, jadi tiap baris ditampilkan sebagai kartu.
  return (
    <>
      <ul className="space-y-3 md:hidden">{kartuHP}</ul>
      <div className="hidden overflow-x-auto rounded-xl md:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-surface text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              {kolom.map((k) => (
                <th key={k.judul} className={`px-4 py-3.5 ${k.rataKanan ? 'text-right' : 'text-left'}`}>
                  {k.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </>
  )
}

function KotakPesan({ children }: { children: ReactNode }) {
  return <div className="px-4 py-12 text-center text-sm">{children}</div>
}

/** Satu kartu laporan di HP (dipakai keempat tabel laporan). */
export function KartuLaporanHP({ children }: { children: ReactNode }) {
  return <li className="space-y-2 rounded-xl bg-muted p-4 text-sm">{children}</li>
}

/** Kelas baris tabel bergaris (baris genap sedikit abu), seperti mockup. */
export function kelasBaris(indeks: number): string {
  return indeks % 2 === 1 ? 'bg-muted/50' : ''
}
