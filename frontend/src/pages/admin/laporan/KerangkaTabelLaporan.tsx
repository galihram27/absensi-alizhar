import type { ReactNode } from 'react'
import { FileSearch } from 'lucide-react'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

type Props = {
  judul: string
  keterangan: string
  /** Jumlah data di kanan judul, mis. "27 rombel". */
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
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul={props.judul} kanan={props.chip ? `${props.keterangan} · ${props.chip}` : props.keterangan} />

      <IsiDaftar {...props} />

      {hasil && hasil.total > 0 && (
        <Pagination
          page={hasil.page}
          limit={hasil.limit}
          total={hasil.total}
          satuan={props.satuan}
          onGantiHalaman={props.onGantiHalaman}
          className="border-t border-border px-5 py-3"
        />
      )}
    </Kartu>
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
      <div className="space-y-3 p-5">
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

  // Di HP tabel lebar harus digeser, jadi tiap baris ditampilkan sebagai baris daftar.
  return (
    <>
      <ul className="divide-y divide-border md:hidden">{kartuHP}</ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
              {kolom.map((k) => (
                <th key={k.judul} className={`px-5 py-2.5 font-semibold ${k.rataKanan ? 'text-right' : 'text-left'}`}>
                  {k.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">{children}</tbody>
        </table>
      </div>
    </>
  )
}

function KotakPesan({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-sm">{children}</div>
}

/** Satu baris laporan di HP (dipakai keempat tabel laporan). */
export function KartuLaporanHP({ children }: { children: ReactNode }) {
  return <li className="space-y-2 px-5 py-3.5 text-sm">{children}</li>
}
