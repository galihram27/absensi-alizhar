import type { ReactNode } from 'react'
import { Eye, Search, Users } from 'lucide-react'
import { Kartu } from '@/components/bersama/Kartu'
import { Pagination } from '@/components/bersama/Pagination'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { LABEL_JENIS_KELAMIN } from '@/lib/format'
import type { DaftarMurid, FilterStatus, Kelas } from '@/services/dataSekolahService'

type Props = {
  /** Grup tombol tingkat & rombel, ditaruh di kiri baris alat. */
  pemilihRombel: ReactNode
  kelasTerpilih: Kelas | null
  hasil: DaftarMurid | null
  memuat: boolean
  error: string
  pencarian: string
  status: FilterStatus
  onCari: (teks: string) => void
  onGantiStatus: (status: FilterStatus) => void
  onGantiHalaman: (page: number) => void
  onLihat: (idMurid: number) => void
  onCobaLagi: () => void
}

/** Satu kartu berisi: pemilih rombel + pencarian + filter status, keterangan rombel, tabel siswa, dan paginasi. */
export function TabelSiswa(props: Props) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        {props.pemilihRombel}
        <div className="flex w-full flex-wrap gap-2.5 lg:w-auto">
          <div className="relative min-w-0 flex-1 lg:w-60 lg:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={props.pencarian}
              onChange={(e) => props.onCari(e.target.value)}
              placeholder="Cari nama atau NIS"
              aria-label="Cari nama atau NIS siswa"
              className="h-10 rounded-[10px] bg-card pl-9"
            />
          </div>
          <Select value={props.status} onValueChange={(v) => props.onGantiStatus(v as FilterStatus)}>
            <SelectTrigger aria-label="Filter status" className="h-10! w-36 rounded-[10px] bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua status</SelectItem>
              <SelectItem value="aktif">Aktif</SelectItem>
              <SelectItem value="nonaktif">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {props.kelasTerpilih && <KeteranganRombel kelas={props.kelasTerpilih} />}

      <IsiDaftar {...props} />

      {props.hasil && props.hasil.total > 0 && (
        <Pagination
          page={props.hasil.page}
          limit={props.hasil.limit}
          total={props.hasil.total}
          satuan="siswa"
          onGantiHalaman={props.onGantiHalaman}
          className="border-t border-border px-5 py-3"
        />
      )}
    </Kartu>
  )
}

/** "Kelas 7A", lalu "13 siswa, wali kelas …" dalam warna abu */
function KeteranganRombel({ kelas }: { kelas: Kelas }) {
  return (
    <p className="border-b border-border px-5 py-3 text-[13px] text-muted-foreground">
      <span className="font-semibold text-foreground">Kelas {kelas.namaKelas}</span>
      <span className="ml-2">
        {kelas.jumlahSiswa} siswa, wali kelas {kelas.waliKelas ?? '–'}
      </span>
    </p>
  )
}

function IsiDaftar(props: Props) {
  const { hasil, memuat, error, pencarian, onCobaLagi } = props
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

  if (memuat || !hasil) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    )
  }

  if (hasil.data.length === 0) {
    return (
      <KotakPesan>
        <Users className="mx-auto mb-2 size-8 text-muted-foreground" />
        <p className="font-medium">Belum ada data siswa</p>
        {pencarian && <p className="text-muted-foreground">Coba ubah kata kunci pencarian atau filter status.</p>}
      </KotakPesan>
    )
  }

  // Di HP tabel harus digeser, jadi tiap siswa ditampilkan sebagai baris daftar.
  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {hasil.data.map((murid) => (
          <BarisSiswaHP key={murid.id} murid={murid} onLihat={props.onLihat} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <TabelLayarLebar hasil={hasil} onLihat={props.onLihat} />
      </div>
    </>
  )
}

type Murid = DaftarMurid['data'][number]

function teksJenisKelamin(murid: Murid) {
  return murid.jenisKelamin ? LABEL_JENIS_KELAMIN[murid.jenisKelamin] : '–'
}

function TombolLihat({ murid, onLihat }: { murid: Murid; onLihat: (idMurid: number) => void }) {
  // Hanya "Lihat": data siswa berasal dari sinkronisasi, jadi tidak bisa diubah di sini.
  return (
    <button
      type="button"
      onClick={() => onLihat(murid.id)}
      aria-label={`Lihat detail ${murid.nama}`}
      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Eye className="size-[18px]" />
    </button>
  )
}

function TabelLayarLebar({ hasil, onLihat }: { hasil: DaftarMurid; onLihat: (idMurid: number) => void }) {
  const nomorAwal = (hasil.page - 1) * hasil.limit
  return (
    <table className="w-full min-w-[720px] text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
          <th className="w-16 px-5 py-2.5 font-semibold">No</th>
          <th className="px-5 py-2.5 font-semibold">NIS</th>
          <th className="px-5 py-2.5 font-semibold">Nama siswa</th>
          <th className="px-5 py-2.5 font-semibold">Jenis kelamin</th>
          <th className="px-5 py-2.5 font-semibold">Status</th>
          <th className="px-5 py-2.5">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {hasil.data.map((murid, i) => (
          <tr key={murid.id}>
            <td className="px-5 py-2.5 tabular-nums">{nomorAwal + i + 1}</td>
            <td className="px-5 py-2.5 text-[13px] tabular-nums">{murid.nis}</td>
            <td className="px-5 py-2.5 font-semibold">{murid.nama}</td>
            <td className="px-5 py-2.5">{teksJenisKelamin(murid)}</td>
            <td className="px-5 py-2.5">
              <StatusBadge aktif={murid.aktif} />
            </td>
            <td className="px-5 py-2.5 text-right">
              <TombolLihat murid={murid} onLihat={onLihat} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function BarisSiswaHP({ murid, onLihat }: { murid: Murid; onLihat: (idMurid: number) => void }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{murid.nama}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          NIS <span className="tabular-nums">{murid.nis}</span>, {teksJenisKelamin(murid)}
        </p>
      </div>
      <StatusBadge aktif={murid.aktif} />
      <TombolLihat murid={murid} onLihat={onLihat} />
    </li>
  )
}

function KotakPesan({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-sm">{children}</div>
}
