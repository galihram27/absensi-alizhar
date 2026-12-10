import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export const SEMUA_KELAS = 'semua'

export type FilterLayar = { dari: string; sampai: string; idKelas: string }

type Props = {
  nilai: FilterLayar
  onUbah: (nilai: FilterLayar) => void
  opsiKelas: { id: number; nama: string }[]
}

/** Baris filter di kepala kartu riwayat: dari – sampai tanggal + kelas. Berlaku langsung saat diubah. */
export function FilterRiwayat({ nilai, onUbah, opsiKelas }: Props) {
  const ubah = (perubahan: Partial<FilterLayar>) => onUbah({ ...nilai, ...perubahan })
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex items-center gap-2">
        <Input
          type="date"
          value={nilai.dari}
          max={nilai.sampai}
          // Tanggal kosong (dihapus lewat keyboard) diabaikan agar API tidak dipanggil dengan rentang tidak lengkap.
          onChange={(e) => e.target.value && ubah({ dari: e.target.value })}
          aria-label="Dari tanggal"
          className="h-10 w-40 rounded-[10px] bg-card"
        />
        <span className="text-muted-foreground">–</span>
        <Input
          type="date"
          value={nilai.sampai}
          min={nilai.dari}
          onChange={(e) => e.target.value && ubah({ sampai: e.target.value })}
          aria-label="Sampai tanggal"
          className="h-10 w-40 rounded-[10px] bg-card"
        />
      </div>
      <Select value={nilai.idKelas} onValueChange={(v) => ubah({ idKelas: v })}>
        <SelectTrigger aria-label="Kelas" className="h-10! w-36 rounded-[10px] bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={SEMUA_KELAS}>Semua kelas</SelectItem>
          {opsiKelas.map((k) => (
            <SelectItem key={k.id} value={String(k.id)}>
              Kelas {k.nama}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
