import { Eye, Search, Users } from 'lucide-react'
import { Pagination } from '@/components/bersama/Pagination'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { LABEL_JENIS_KELAMIN } from '@/lib/format'
import type { DaftarMurid, FilterStatus } from '@/services/dataSekolahService'

type Props = {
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

/** Search + filter status + tabel siswa satu rombel. */
export function TabelSiswa(props: Props) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={props.pencarian}
            onChange={(e) => props.onCari(e.target.value)}
            placeholder="Cari nama atau NIS siswa..."
            aria-label="Cari nama atau NIS siswa"
            className="h-11 rounded-xl border-0 bg-muted pl-11"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Status:</span>
          <Select value={props.status} onValueChange={(v) => props.onGantiStatus(v as FilterStatus)}>
            <SelectTrigger aria-label="Filter status" className="h-11 w-40 rounded-xl border-0 bg-muted px-4 font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Status</SelectItem>
              <SelectItem value="aktif">Aktif</SelectItem>
              <SelectItem value="nonaktif">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <IsiDaftar {...props} />

      {props.hasil && props.hasil.total > 0 && (
        <Pagination
          page={props.hasil.page}
          limit={props.hasil.limit}
          total={props.hasil.total}
          satuan="siswa"
          onGantiHalaman={props.onGantiHalaman}
        />
      )}
    </>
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
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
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

  // Di HP tabel harus digeser dan kolom Status/Aksi tersembunyi, jadi tiap siswa ditampilkan sebagai kartu.
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {hasil.data.map((murid) => (
          <KartuSiswaHP key={murid.id} murid={murid} waliKelas={hasil.kelas.waliKelas} onLihat={props.onLihat} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-xl bg-card shadow-sm md:block">
        <TabelLayarLebar hasil={hasil} onLihat={props.onLihat} />
      </div>
    </>
  )
}

type Murid = DaftarMurid['data'][number]

function TabelLayarLebar({ hasil, onLihat }: { hasil: DaftarMurid; onLihat: (idMurid: number) => void }) {
  const nomorAwal = (hasil.page - 1) * hasil.limit
  return (
    <table className="w-full min-w-[720px] text-sm">
      <thead className="bg-surface text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <tr>
          <th className="px-5 py-4">No</th>
          <th className="px-5 py-4">Nama Siswa</th>
          <th className="px-5 py-4">Jenis Kelamin</th>
          <th className="px-5 py-4">Wali Kelas</th>
          <th className="px-5 py-4">Status</th>
          <th className="px-5 py-4 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody>
        {hasil.data.map((murid, i) => (
          <tr key={murid.id} className="border-t border-border">
            <td className="px-5 py-4 text-muted-foreground">{nomorAwal + i + 1}</td>
            <td className="px-5 py-4">
              <p className="font-semibold">{murid.nama}</p>
              <p className="text-xs text-muted-foreground">NIS: {murid.nis}</p>
            </td>
            <td className="px-5 py-4">{murid.jenisKelamin ? LABEL_JENIS_KELAMIN[murid.jenisKelamin] : '-'}</td>
            <td className="px-5 py-4 text-muted-foreground">{hasil.kelas.waliKelas ?? '-'}</td>
            <td className="px-5 py-4">
              <StatusBadge aktif={murid.aktif} />
            </td>
            <td className="px-5 py-4 text-right">
              {/* Mockup: ikon pensil (ubah). Diganti "Lihat" karena data siswa hanya dari sinkronisasi. TODO(desain) */}
              <button
                type="button"
                onClick={() => onLihat(murid.id)}
                aria-label={`Lihat detail ${murid.nama}`}
                className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Eye className="size-4" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function KartuSiswaHP({ murid, waliKelas, onLihat }: { murid: Murid; waliKelas: string | null; onLihat: (idMurid: number) => void }) {
  return (
    <li className="space-y-3 rounded-xl bg-card p-4 text-sm shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{murid.nama}</p>
          <p className="text-xs text-muted-foreground">NIS: {murid.nis}</p>
        </div>
        <StatusBadge aktif={murid.aktif} />
      </div>
      <p className="text-xs text-muted-foreground">
        {murid.jenisKelamin ? LABEL_JENIS_KELAMIN[murid.jenisKelamin] : '-'} • Wali kelas: {waliKelas ?? '-'}
      </p>
      <Button variant="outline" className="w-full" onClick={() => onLihat(murid.id)}>
        <Eye className="size-4" />
        Lihat Detail
      </Button>
    </li>
  )
}

function KotakPesan({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-card px-5 py-12 text-center text-sm shadow-sm">{children}</div>
}
