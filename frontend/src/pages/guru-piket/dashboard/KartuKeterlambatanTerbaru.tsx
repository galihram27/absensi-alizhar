import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Layers, Search, Users } from 'lucide-react'
import { SelectFilter, type OpsiFilter } from '@/components/bersama/SelectFilter'
import { Skeleton } from '@/components/ui/skeleton'
import { inisial } from '@/lib/format'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { ChipKelas } from '../bersama/ChipPiket'
import { formatMenitDetik, sisaMs, statusDiLayar } from '../bersama/pembinaan'

const JUMLAH_DITAMPILKAN = 5
const SEMUA = 'semua'

const OPSI_TINGKAT: OpsiFilter[] = [
  { value: SEMUA, label: 'Semua Tingkat', ikon: Layers },
  { value: '7', label: 'Kelas 7', ikon: Users },
  { value: '8', label: 'Kelas 8', ikon: Users },
  { value: '9', label: 'Kelas 9', ikon: Users },
]

type Props = { daftar: ItemKeterlambatan[] | null; sekarang: Date; batasMasuk: string }

/** "Keterlambatan Terbaru Hari Ini": pencarian & filter tingkat dilakukan di browser (datanya hanya hari ini). */
export function KartuKeterlambatanTerbaru({ daftar, sekarang, batasMasuk }: Props) {
  const [cari, setCari] = useState('')
  const [tingkat, setTingkat] = useState(SEMUA)

  const kataKunci = cari.trim().toLowerCase()
  const tersaring = (daftar ?? []).filter((d) => {
    const cocokTingkat = tingkat === SEMUA || String(d.tingkat) === tingkat
    const cocokCari = !kataKunci || d.nama.toLowerCase().includes(kataKunci) || d.kelas.toLowerCase().includes(kataKunci)
    return cocokTingkat && cocokCari
  })
  const ditampilkan = tersaring.slice(0, JUMLAH_DITAMPILKAN)

  return (
    <section className="flex flex-col rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            Keterlambatan Terbaru Hari Ini
            <span className="size-2 rounded-full bg-accent-red" aria-hidden="true" />
          </h2>
          <p className="text-xs text-muted-foreground">Log pencatatan manual gerbang pagi (lewat {batasMasuk} WIB)</p>
        </div>
        {/* TODO(desain): nama gerbang di mockup ("Pintu Gerbang Utama") belum ada di data. */}
        <span className="rounded-lg bg-badge-bahaya px-3 py-1.5 text-xs font-medium text-badge-bahaya-foreground">Gerbang tutup {batasMasuk} WIB</span>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama siswa atau kelas…"
            aria-label="Cari nama siswa atau kelas"
            className="h-11 w-full rounded-xl bg-muted pr-4 pl-11 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <SelectFilter judul="Filter tingkat" value={tingkat} onChange={setTingkat} opsi={OPSI_TINGKAT} nilaiSemua={SEMUA} />
      </div>

      <div className="flex-1 space-y-2">
        {daftar === null && [1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        {daftar !== null && ditampilkan.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {daftar.length === 0 ? 'Belum ada siswa terlambat hari ini.' : 'Tidak ada siswa yang cocok dengan pencarian.'}
          </p>
        )}
        {ditampilkan.map((item) => (
          <div key={item.id} className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-sm font-semibold">{inisial(item.nama)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2">
                <span className="truncate font-semibold">{item.nama}</span>
                <ChipKelas kelas={item.kelas} />
              </p>
              <p className="text-xs text-muted-foreground">
                NIS: {item.nis} • <span className="text-destructive">Tiba: {item.jamDatang} WIB</span>
              </p>
            </div>
            <BadgeStatus item={item} sekarang={sekarang} />
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
        <span className="text-muted-foreground">
          Menampilkan {ditampilkan.length} dari {tersaring.length} siswa terlambat hari ini
        </span>
        <Link to="/piket/riwayat" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          Lihat Semua Log Gerbang <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  )
}

function BadgeStatus({ item, sekarang }: { item: ItemKeterlambatan; sekarang: Date }) {
  if (statusDiLayar(item, sekarang) !== 'SEDANG') {
    return <span className="shrink-0 rounded-lg bg-badge-aktif px-3 py-1 text-xs font-medium text-badge-aktif-foreground">Pembinaan Selesai</span>
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-badge-peringatan px-3 py-1 text-xs font-medium text-badge-peringatan-foreground">
      <span className="size-1.5 rounded-full bg-status-sakit" aria-hidden="true" />
      Sedang Pembinaan • <span className="tabular-nums">{formatMenitDetik(sisaMs(item, sekarang))}</span>
    </span>
  )
}
