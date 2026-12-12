import type { ReactNode } from 'react'
import { UserX } from 'lucide-react'
import { Kartu } from '@/components/bersama/Kartu'
import { Pagination } from '@/components/bersama/Pagination'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatWaktuRelatif } from '@/lib/format'
import { LABEL_ROLE, type Akun, type DaftarAkun } from '@/services/akunService'

type Props = {
  /** Tab peran di kepala kartu. */
  tab: ReactNode
  /** Kotak pencarian + filter status. */
  alat: ReactNode
  hasil: DaftarAkun | null
  memuat: boolean
  error: string
  adaFilter: boolean
  idAkunSaya: number | undefined
  onEdit: (akun: Akun) => void
  onResetPassword: (akun: Akun) => void
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

/** Kartu daftar akun: tab peran, alat pencarian, tabel, dan paginasi. */
export function TabelAkun(props: Props) {
  const { hasil } = props
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      {props.tab}
      <div className="border-b border-border px-5 py-3">{props.alat}</div>

      <IsiDaftar {...props} />

      {hasil && hasil.total > 0 && (
        <Pagination
          page={hasil.page}
          limit={hasil.limit}
          total={hasil.total}
          satuan="akun"
          onGantiHalaman={props.onGantiHalaman}
          className="border-t border-border px-5 py-3"
        />
      )}
    </Kartu>
  )
}

function IsiDaftar({ hasil, memuat, error, adaFilter, idAkunSaya, onEdit, onResetPassword, onCobaLagi }: Props) {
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

  if (memuat && !hasil) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  if (!hasil || hasil.data.length === 0) {
    return (
      <KotakPesan>
        <UserX className="mx-auto mb-2 size-8 text-muted-foreground" />
        <p className="font-medium">Belum ada akun</p>
        {adaFilter && <p className="text-muted-foreground">Coba ubah kata kunci pencarian atau filter.</p>}
      </KotakPesan>
    )
  }

  // Di HP tabel harus digeser, jadi tiap akun ditampilkan sebagai baris daftar.
  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {hasil.data.map((akun) => (
          <BarisAkunHP
            key={akun.id}
            akun={akun}
            milikSaya={akun.id === idAkunSaya}
            onEdit={() => onEdit(akun)}
            onResetPassword={() => onResetPassword(akun)}
          />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Nama</th>
              <th className="px-4 py-2.5 font-semibold">Username / NIK</th>
              <th className="px-4 py-2.5 font-semibold">Peran</th>
              <th className="px-4 py-2.5 font-semibold">Login terakhir</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {hasil.data.map((akun) => (
              <BarisAkun
                key={akun.id}
                akun={akun}
                milikSaya={akun.id === idAkunSaya}
                onEdit={() => onEdit(akun)}
                onResetPassword={() => onResetPassword(akun)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

type PropsAkun = { akun: Akun; milikSaya: boolean; onEdit: () => void; onResetPassword: () => void }

/** Username untuk guru/admin, NIK tersamar untuk orang tua. */
function teksLogin(akun: Akun) {
  return akun.username ?? akun.nikTersamar ?? '–'
}

function BarisAkun({ akun, milikSaya, onEdit, onResetPassword }: PropsAkun) {
  return (
    <tr>
      <td className="px-5 py-3">
        <NamaAkun akun={akun} milikSaya={milikSaya} />
      </td>
      <td className="px-4 py-3 text-[13px] tabular-nums">{teksLogin(akun)}</td>
      <td className="px-4 py-3">{LABEL_ROLE[akun.role]}</td>
      <td className="px-4 py-3 text-muted-foreground">{teksTerakhirLogin(akun)}</td>
      <td className="px-4 py-3">
        <StatusBadge aktif={akun.status === 'AKTIF'} />
      </td>
      <td className="px-5 py-3">
        <div className="flex justify-end gap-2">
          <TombolAksi onEdit={onEdit} onResetPassword={onResetPassword} />
        </div>
      </td>
    </tr>
  )
}

function BarisAkunHP({ akun, milikSaya, onEdit, onResetPassword }: PropsAkun) {
  return (
    <li className="space-y-2.5 px-5 py-3.5 text-sm">
      <div className="flex items-start justify-between gap-3">
        <NamaAkun akun={akun} milikSaya={milikSaya} />
        <StatusBadge aktif={akun.status === 'AKTIF'} />
      </div>
      <p className="text-xs text-muted-foreground">
        {LABEL_ROLE[akun.role]}, <span className="tabular-nums">{teksLogin(akun)}</span>
        <br />
        Login terakhir: {teksTerakhirLogin(akun)}
      </p>
      <div className="flex gap-2">
        <TombolAksi onEdit={onEdit} onResetPassword={onResetPassword} />
      </div>
    </li>
  )
}

function NamaAkun({ akun, milikSaya }: { akun: Akun; milikSaya: boolean }) {
  // Keterangan mis. "Guru Ampu, Wali Kelas 7A"; bila kosong pakai nama peran.
  const subJudul = akun.keterangan.length > 0 ? akun.keterangan.join(', ') : LABEL_ROLE[akun.role]
  return (
    <div className="min-w-0">
      <p className="font-semibold">
        {akun.nama}
        {milikSaya && <span className="ml-2 rounded-full bg-badge-aktif px-1.5 py-px text-[10px] font-semibold text-badge-aktif-foreground">Anda</span>}
      </p>
      <p className="truncate text-xs text-muted-foreground">{subJudul}</p>
    </div>
  )
}

function TombolAksi({ onEdit, onResetPassword }: { onEdit: () => void; onResetPassword: () => void }) {
  return (
    <>
      <Button variant="outline" size="sm" className="h-8 rounded-lg bg-card" onClick={onEdit}>
        Edit
      </Button>
      <Button variant="outline" size="sm" className="h-8 rounded-lg bg-card" onClick={onResetPassword}>
        Reset sandi
      </Button>
    </>
  )
}

function teksTerakhirLogin(akun: Akun): string {
  return akun.terakhirLogin ? formatWaktuRelatif(akun.terakhirLogin) : 'Belum pernah'
}

function KotakPesan({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-sm">{children}</div>
}
