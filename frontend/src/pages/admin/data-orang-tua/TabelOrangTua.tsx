import type { ReactNode } from 'react'
import { MessageSquareText, Users } from 'lucide-react'
import { Kartu } from '@/components/bersama/Kartu'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNoHp } from '@/lib/format'
import { tautanWhatsApp } from '@/lib/whatsapp'
import type { DaftarOrangTua, OrangTua } from '@/services/orangTuaService'

type Props = {
  /** Kotak pencarian + filter kelas di atas tabel. */
  alat: ReactNode
  hasil: DaftarOrangTua | null
  memuat: boolean
  error: string
  adaFilter: boolean
  onEdit: (ortu: OrangTua) => void
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

/** Satu kartu berisi alat pencarian, tabel orang tua, dan paginasi. */
export function TabelOrangTua(props: Props) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">{props.alat}</div>

      <IsiDaftar {...props} />

      {props.hasil && props.hasil.total > 0 && (
        <Pagination
          page={props.hasil.page}
          limit={props.hasil.limit}
          total={props.hasil.total}
          satuan="orang tua"
          onGantiHalaman={props.onGantiHalaman}
          className="border-t border-border px-5 py-3"
        />
      )}
    </Kartu>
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
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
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

  // Di HP tabel harus digeser, jadi tiap orang tua ditampilkan sebagai baris daftar.
  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {hasil.data.map((ortu) => (
          <BarisOrangTuaHP key={ortu.id} ortu={ortu} onEdit={() => onEdit(ortu)} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Nama orang tua</th>
              <th className="px-5 py-2.5 font-semibold">NIK</th>
              <th className="px-5 py-2.5 font-semibold">No. HP</th>
              <th className="px-5 py-2.5 font-semibold">Anak terhubung</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {hasil.data.map((ortu) => (
              <BarisOrangTua key={ortu.id} ortu={ortu} onEdit={() => onEdit(ortu)} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function NamaDanEmail({ ortu }: { ortu: OrangTua }) {
  return (
    <>
      <p className="font-semibold">{ortu.nama}</p>
      <p className="text-xs text-muted-foreground">{ortu.email ?? 'Email belum diisi'}</p>
    </>
  )
}

function BarisOrangTua({ ortu, onEdit }: { ortu: OrangTua; onEdit: () => void }) {
  return (
    <tr>
      <td className="px-5 py-3">
        <NamaDanEmail ortu={ortu} />
      </td>
      {/* NIK sudah disamarkan oleh backend (3171********0001). */}
      <td className="px-5 py-3 text-[13px] tabular-nums">{ortu.nik}</td>
      <td className="px-5 py-3 whitespace-nowrap tabular-nums">{formatNoHp(ortu.noHp)}</td>
      <td className="px-5 py-3">
        <DaftarAnak ortu={ortu} />
      </td>
      <td className="px-5 py-3">
        <div className="flex justify-end gap-2">
          <TombolAksi ortu={ortu} onEdit={onEdit} />
        </div>
      </td>
    </tr>
  )
}

function BarisOrangTuaHP({ ortu, onEdit }: { ortu: OrangTua; onEdit: () => void }) {
  return (
    <li className="space-y-2 px-5 py-3.5 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <NamaDanEmail ortu={ortu} />
          <p className="text-xs text-muted-foreground">HP: {formatNoHp(ortu.noHp)}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <TombolAksi ortu={ortu} onEdit={onEdit} />
        </div>
      </div>
      <DaftarAnak ortu={ortu} />
    </li>
  )
}

/** Anak pertama tebal, anak berikutnya di baris kecil di bawahnya. */
function DaftarAnak({ ortu }: { ortu: OrangTua }) {
  const [pertama, ...lainnya] = ortu.anak
  if (!pertama) return <span className="text-muted-foreground">Belum terhubung</span>
  return (
    <div>
      <p>
        {pertama.nama} <span className="text-muted-foreground">{pertama.kelas}</span>
      </p>
      {lainnya.map((anak) => (
        <p key={anak.id} className="text-xs text-muted-foreground">
          {anak.nama} <span className="text-muted-foreground">{anak.kelas}</span>
        </p>
      ))}
    </div>
  )
}

function TombolAksi({ ortu, onEdit }: { ortu: OrangTua; onEdit: () => void }) {
  const tautanWa = tautanWhatsApp(ortu.noHp)
  // TODO(desain): desain baru hanya punya tombol "Edit"; tombol WhatsApp dipertahankan sebagai ikon kecil.
  return (
    <>
      {tautanWa && (
        <Button variant="outline" size="icon" className="size-8 rounded-lg bg-card" asChild>
          <a href={tautanWa} target="_blank" rel="noopener noreferrer" aria-label={`Hubungi ${ortu.nama} via WhatsApp`} title="Hubungi via WhatsApp">
            <MessageSquareText className="size-4" />
          </a>
        </Button>
      )}
      <Button variant="outline" size="sm" className="h-8 rounded-lg bg-card" onClick={onEdit}>
        Edit
      </Button>
    </>
  )
}

function KotakPesan({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-sm">{children}</div>
}
