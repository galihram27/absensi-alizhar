import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { namaBulan } from '@/lib/tanggal'
import type { StatusFilterRiwayat } from '@/services/guruPiketService'

export const SEMUA = 'semua'

export type NilaiStatus = StatusFilterRiwayat | typeof SEMUA

type Props = {
  pilihanBulan: string[]
  bulan: string
  onUbahBulan: (bulan: string) => void
  opsiKelas: { id: number; nama: string }[]
  idKelas: string
  onUbahKelas: (idKelas: string) => void
  status: NilaiStatus
  onUbahStatus: (status: NilaiStatus) => void
  ambang: { arahanBk: number; panggilanOrtu: number } | null
  cari: string
  onUbahCari: (cari: string) => void
}

/** Baris filter di kepala kartu riwayat: bulan, kelas, status/tindak lanjut, dan pencarian. */
export function FilterRiwayatPiket(props: Props) {
  const { ambang } = props
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {/* TODO(desain): desain memakai rentang tanggal, tetapi API riwayat piket menyaring per bulan. */}
      <Select value={props.bulan} onValueChange={props.onUbahBulan}>
        <SelectTrigger aria-label="Bulan" className="h-10! w-44 rounded-[10px] bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {props.pilihanBulan.map((b, i) => (
            <SelectItem key={b} value={b}>
              {i === 0 ? `Bulan ini (${namaBulan(b, 'short')})` : namaBulan(b, 'long')}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={props.idKelas} onValueChange={props.onUbahKelas}>
        <SelectTrigger aria-label="Kelas" className="h-10! w-36 rounded-[10px] bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={SEMUA}>Semua kelas</SelectItem>
          {props.opsiKelas.map((k) => (
            <SelectItem key={k.id} value={String(k.id)}>
              Kelas {k.nama}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={props.status} onValueChange={(v) => props.onUbahStatus(v as NilaiStatus)}>
        <SelectTrigger aria-label="Status dan tindak lanjut" className="h-10! w-48 rounded-[10px] bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SEMUA}>Semua tindak lanjut</SelectItem>
          <SelectItem value="SEDANG">Sedang pembinaan</SelectItem>
          <SelectItem value="SELESAI">Pembinaan selesai</SelectItem>
          <SelectItem value="ARAHAN_BK">{ambang ? `Arahan BK (≥${ambang.arahanBk}×)` : 'Arahan BK'}</SelectItem>
          <SelectItem value="PANGGILAN_ORTU">{ambang ? `Panggilan orang tua (≥${ambang.panggilanOrtu}×)` : 'Panggilan orang tua'}</SelectItem>
        </SelectContent>
      </Select>

      <div className="relative w-full sm:ml-auto sm:w-56">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={props.cari}
          onChange={(e) => props.onUbahCari(e.target.value)}
          placeholder="Cari siswa"
          aria-label="Cari nama siswa atau NIS"
          className="h-10 rounded-[10px] bg-card pl-9"
        />
      </div>
    </div>
  )
}
