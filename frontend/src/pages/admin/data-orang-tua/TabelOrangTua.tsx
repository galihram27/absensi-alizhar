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

/** Kartu berisi tabel "Data Orang Tua & Wali Murid" + paginasi. */
export function TabelOrangTua(props: Props) {
  return (
    <section className="rounded-xl bg-card p-4 shadow-sm md:p-5">
      <IsiDaftar {...props} />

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

function IsiDaftar({ hasil, memuat, error, adaFilter, onEdit, onCobaLagi }: Props) {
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
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (hasil.data.length === 0) {
    return (
      <KotakPesan>
        <Users className="mx-auto mb-2 size-8 text-muted-foreground" />
        <p className="font-medium">Belum ada data orang tua</p>
        {adaFilter && <p className="text-muted-foreground">Coba ubah kata kunci pencarian atau filter kelas.</p>}
      </KotakPesan>
    )
  }

  const nomorAwal = (hasil.page - 1) * hasil.limit
  // Di HP tabel harus digeser dan tombol aksi tersembunyi, jadi tiap orang tua ditampilkan sebagai kartu.
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {hasil.data.map((ortu) => (
          <KartuOrangTuaHP key={ortu.id} ortu={ortu} onEdit={() => onEdit(ortu)} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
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
            {hasil.data.map((ortu, i) => (
              <BarisOrangTua key={ortu.id} nomor={nomorAwal + i + 1} ortu={ortu} onEdit={() => onEdit(ortu)} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function BarisOrangTua({ nomor, ortu, onEdit }: { nomor: number; ortu: OrangTua; onEdit: () => void }) {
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
        <DaftarAnak ortu={ortu} />
      </td>
      <td className={`${sel} rounded-r-xl`}>
        <div className="flex justify-end gap-2">
          <TombolAksi ortu={ortu} onEdit={onEdit} />
        </div>
      </td>
    </tr>
  )
}

function KartuOrangTuaHP({ ortu, onEdit }: { ortu: OrangTua; onEdit: () => void }) {
  return (
    <li className="space-y-3 rounded-xl bg-muted p-4 text-sm">
      <div>
        <p className="font-semibold">{ortu.nama}</p>
        <p className="text-xs text-muted-foreground">{ortu.email ?? 'Email belum diisi'}</p>
        <p className="text-xs text-muted-foreground">HP: {formatNoHp(ortu.noHp)}</p>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-muted-foreground">Anak yang terhubung:</p>
        <DaftarAnak ortu={ortu} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <TombolAksi ortu={ortu} onEdit={onEdit} />
      </div>
    </li>
  )
}

function DaftarAnak({ ortu }: { ortu: OrangTua }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ortu.anak.length === 0 && <span className="text-xs text-muted-foreground">Belum terhubung</span>}
      {ortu.anak.map((anak) => (
        <span key={anak.id} className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-medium">
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          {anak.nama} • {anak.kelas}
        </span>
      ))}
    </div>
  )
}

function TombolAksi({ ortu, onEdit }: { ortu: OrangTua; onEdit: () => void }) {
  const tautanWa = tautanWhatsApp(ortu.noHp)
  return (
    <>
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
    </>
  )
}

function KotakPesan({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-muted px-4 py-12 text-center text-sm">{children}</div>
}
