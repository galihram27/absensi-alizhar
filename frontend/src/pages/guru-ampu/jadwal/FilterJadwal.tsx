import { TabGaris } from '@/components/bersama/TabGaris'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LABEL_HARI } from '@/lib/format'
import type { Hari, JadwalGuru } from '@/services/guruAmpuService'

export const SEMUA = 'semua'
const DAFTAR_HARI: Hari[] = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT']

export type NilaiFilter = { hari: Hari | typeof SEMUA; idKelas: string; idMapel: string }

/** Tab hari Senin–Jumat + "Semua hari", diletakkan di kepala kartu jadwal. */
export function TabHari({ nilai, onChange }: { nilai: NilaiFilter; onChange: (nilai: NilaiFilter) => void }) {
  const item = [...DAFTAR_HARI.map((hari) => ({ nilai: hari as NilaiFilter['hari'], label: LABEL_HARI[hari] })), { nilai: SEMUA as NilaiFilter['hari'], label: 'Semua hari' }]
  return <TabGaris item={item} nilai={nilai.hari} onUbah={(hari) => onChange({ ...nilai, hari })} label="Pilih hari" />
}

type PropsPilihan = {
  nilai: NilaiFilter
  onChange: (nilai: NilaiFilter) => void
  opsiKelas: JadwalGuru['opsiKelas']
  opsiMapel: JadwalGuru['opsiMapel']
}

/**
 * Dropdown rombel & mapel. Hanya tampil bila guru mengajar lebih dari satu rombel/mapel.
 * TODO(desain): dropdown ini tidak ada di desain baru; dipertahankan agar jadwal tetap bisa disaring.
 */
export function PilihanKelasMapel({ nilai, onChange, opsiKelas, opsiMapel }: PropsPilihan) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {opsiKelas.length > 1 && (
        <Select value={nilai.idKelas} onValueChange={(idKelas) => onChange({ ...nilai, idKelas })}>
          <SelectTrigger aria-label="Pilih rombel" className="h-10! w-36 rounded-[10px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEMUA}>Semua kelas</SelectItem>
            {opsiKelas.map((k) => (
              <SelectItem key={k.id} value={String(k.id)}>
                Kelas {k.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {opsiMapel.length > 1 && (
        <Select value={nilai.idMapel} onValueChange={(idMapel) => onChange({ ...nilai, idMapel })}>
          <SelectTrigger aria-label="Pilih mata pelajaran" className="h-10! w-44 rounded-[10px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEMUA}>Semua mapel</SelectItem>
            {opsiMapel.map((m) => (
              <SelectItem key={m.id} value={String(m.id)}>
                {m.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}
