import { BookOpen, Users } from 'lucide-react'
import { SelectFilter, type OpsiFilter } from '@/components/bersama/SelectFilter'
import { LABEL_HARI } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Hari, JadwalGuru } from '@/services/guruAmpuService'

export const SEMUA = 'semua'
const DAFTAR_HARI: Hari[] = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT']

export type NilaiFilter = { hari: Hari | typeof SEMUA; idKelas: string; idMapel: string }

type Props = {
  nilai: NilaiFilter
  onChange: (nilai: NilaiFilter) => void
  /** Hari ini (bila hari sekolah) diberi titik penanda di tab-nya. */
  hariIni: Hari | null
  opsiKelas: JadwalGuru['opsiKelas']
  opsiMapel: JadwalGuru['opsiMapel']
}

/** Tab hari + dropdown rombel & mapel di halaman Jadwal Mengajar. */
export function FilterJadwal({ nilai, onChange, hariIni, opsiKelas, opsiMapel }: Props) {
  const pilihanKelas: OpsiFilter[] = [
    { value: SEMUA, label: 'Semua Kelas', ikon: Users },
    ...opsiKelas.map((k) => ({ value: String(k.id), label: `Kelas ${k.nama}`, ikon: Users })),
  ]
  const pilihanMapel: OpsiFilter[] = [
    { value: SEMUA, label: 'Semua Mapel', ikon: BookOpen },
    ...opsiMapel.map((m) => ({ value: String(m.id), label: m.nama, ikon: BookOpen })),
  ]

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card p-4 shadow-sm">
      <div role="tablist" aria-label="Pilih hari" className="flex flex-wrap gap-1">
        <TabHari label="Semua Hari" aktif={nilai.hari === SEMUA} onClick={() => onChange({ ...nilai, hari: SEMUA })} />
        {DAFTAR_HARI.map((hari) => (
          <TabHari
            key={hari}
            label={LABEL_HARI[hari]}
            aktif={nilai.hari === hari}
            adalahHariIni={hari === hariIni}
            onClick={() => onChange({ ...nilai, hari })}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <SelectFilter
          judul="Pilih rombel"
          value={nilai.idKelas}
          onChange={(idKelas) => onChange({ ...nilai, idKelas })}
          opsi={pilihanKelas}
          nilaiSemua={SEMUA}
        />
        <SelectFilter
          judul="Mata pelajaran"
          value={nilai.idMapel}
          onChange={(idMapel) => onChange({ ...nilai, idMapel })}
          opsi={pilihanMapel}
          nilaiSemua={SEMUA}
        />
      </div>
    </div>
  )
}

type PropsTab = { label: string; aktif: boolean; adalahHariIni?: boolean; onClick: () => void }

function TabHari({ label, aktif, adalahHariIni = false, onClick }: PropsTab) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={aktif}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-colors',
        aktif ? 'bg-primary text-primary-foreground' : 'hover:bg-muted',
      )}
    >
      {label}
      {adalahHariIni && <span className="size-1.5 rounded-full bg-accent-green" aria-label="hari ini" />}
    </button>
  )
}
