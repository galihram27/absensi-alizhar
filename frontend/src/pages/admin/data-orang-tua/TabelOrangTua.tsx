import { MessageSquareText, Pencil, Users } from 'lucide-react'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNoHp } from '@/lib/format'
import { tautanWhatsApp } from '@/lib/whatsapp'
import type { DaftarOrangTua, OrangTua } from '@/services/orangTuaService'

type Props = {
  hasil: DaftarOrangTua | null
  memuat: boolean
  error: string
  adaFilter: boolean
  onEdit: (ortu: OrangTua) => void
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

const JUMLAH_KOLOM = 5

/** Kartu berisi tabel "Data Orang Tua & Wali Murid" + paginasi. */
export function TabelOrangTua(props: Props) {
  return (
    <section className="rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-separate border-spacing-y-2 text-sm">
          <thead className="text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2">No</th>
              <th className="px-4 py-2">Nama Orang Tua</th>
              <th className="px-4 py-2">No. WhatsApp / HP</th>
              <th className="px-4 py-2">Anak yang Terhubung</th>
              <th className="px-4 py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <IsiTabel {...props} />
          </tbody>
        </table>
      </div>

      {props.hasil && props.hasil.total > 0 && (
        <Pagination
          page={props.hasil.page}
          limit={props.hasil.limit}
          total={props.hasil.total}
          satuan="data wali murid"
          onGantiHalaman={props.onGantiHalaman}
        />
      )}
    </section>
  )
}

function IsiTabel({ hasil, memuat, error, adaFilter, onEdit, onCobaLagi }: Props) {
  if (error) {
    return (
      <BarisPesan>
        <p className="text-destructive">{error}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={onCobaLagi}>
          Coba lagi
        </Button>
      </BarisPesan>
    )
  }

  if (memuat || !hasil) {
    return [1, 2, 3, 4].map((i) => (
      <tr key={i}>
        <td colSpan={JUMLAH_KOLOM}>
          <Skeleton className="h-16 w-full rounded-xl" />
        </td>
      </tr>
    ))
  }

  if (hasil.data.length === 0) {
    return (
      <BarisPesan>
        <Users className="mx-auto mb-2 size-8 text-muted-foreground" />
        <p className="font-medium">Belum ada data orang tua</p>
        {adaFilter && <p className="text-muted-foreground">Coba ubah kata kunci pencarian atau filter kelas.</p>}
      </BarisPesan>
    )
  }

  const nomorAwal = (hasil.page - 1) * hasil.limit
  return hasil.data.map((ortu, i) => (
    <BarisOrangTua key={ortu.id} nomor={nomorAwal + i + 1} ortu={ortu} onEdit={() => onEdit(ortu)} />
  ))
}

function BarisOrangTua({ nomor, ortu, onEdit }: { nomor: number; ortu: OrangTua; onEdit: () => void }) {
  const tautanWa = tautanWhatsApp(ortu.noHp)
  const sel = 'bg-muted px-4 py-3.5 align-middle'

  return (
    <tr>
      <td className={`${sel} rounded-l-xl text-muted-foreground`}>{String(nomor).padStart(2, '0')}</td>
      <td className={sel}>
        <p className="font-semibold">{ortu.nama}</p>
        <p className="text-xs text-muted-foreground">{ortu.email ?? 'Email belum diisi'}</p>
      </td>
      <td className={`${sel} whitespace-nowrap`}>{formatNoHp(ortu.noHp)}</td>
      <td className={sel}>
        <div className="flex flex-wrap gap-1.5">
          {ortu.anak.length === 0 && <span className="text-xs text-muted-foreground">Belum terhubung</span>}
          {ortu.anak.map((anak) => (
            <span key={anak.id} className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              {anak.nama} • {anak.kelas}
            </span>
          ))}
        </div>
      </td>
      <td className={`${sel} rounded-r-xl`}>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" className="bg-card" onClick={onEdit}>
            <Pencil className="size-3.5" />
            Edit
          </Button>
          {tautanWa ? (
            <Button size="sm" asChild>
              <a href={tautanWa} target="_blank" rel="noopener noreferrer" aria-label={`Hubungi ${ortu.nama} via WhatsApp`}>
                <MessageSquareText className="size-3.5" />
                Hubungi
              </a>
            </Button>
          ) : (
            <Button size="sm" disabled title="Nomor HP belum diisi">
              <MessageSquareText className="size-3.5" />
              Hubungi
            </Button>
          )}
        </div>
      </td>
    </tr>
  )
}

function BarisPesan({ children }: { children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={JUMLAH_KOLOM} className="rounded-xl bg-muted px-4 py-12 text-center">
        {children}
      </td>
    </tr>
  )
}
