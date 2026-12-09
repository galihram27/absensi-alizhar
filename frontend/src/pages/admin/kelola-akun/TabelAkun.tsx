import { Pencil, RotateCcw, UserX } from 'lucide-react'
import { Pagination } from '@/components/bersama/Pagination'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatWaktuRelatif, inisial } from '@/lib/format'
import { LABEL_ROLE, type Akun, type DaftarAkun } from '@/services/akunService'

type Props = {
  hasil: DaftarAkun | null
  memuat: boolean
  error: string
  adaFilter: boolean
  idAkunSaya: number | undefined
  /** Waktu data terakhir dimuat, untuk teks "Diperbarui 07:15 WIB". */
  diperbaruiPukul: string
  onEdit: (akun: Akun) => void
  onResetPassword: (akun: Akun) => void
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

/** Kartu "Daftar Akun Terdaftar": tabel akun + paginasi. */
export function TabelAkun(props: Props) {
  const { hasil } = props

  return (
    <section className="rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Daftar Akun Terdaftar</h2>
          {hasil && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
              {hasil.data.length} dari {hasil.total} akun
            </span>
          )}
        </div>
        {/* Mockup: "Diperbarui otomatis • Real-time". Tanpa WebSocket: dimuat ulang tiap 60 detik. TODO(desain) */}
        {props.diperbaruiPukul && <p className="text-xs text-muted-foreground">Diperbarui otomatis • {props.diperbaruiPukul} WIB</p>}
      </div>

      <IsiDaftar {...props} />

      {hasil && hasil.total > 0 && (
        <Pagination page={hasil.page} limit={hasil.limit} total={hasil.total} satuan="akun pengguna" onGantiHalaman={props.onGantiHalaman} />
      )}
    </section>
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
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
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

  const nomorAwal = (hasil.page - 1) * hasil.limit
  // Di HP tabel harus digeser dan tombol Edit/Reset Password tersembunyi, jadi tiap akun ditampilkan sebagai kartu.
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {hasil.data.map((akun) => (
          <KartuAkunHP
            key={akun.id}
            akun={akun}
            milikSaya={akun.id === idAkunSaya}
            onEdit={() => onEdit(akun)}
            onResetPassword={() => onResetPassword(akun)}
          />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[860px] border-separate border-spacing-y-2 text-sm">
          <thead className="text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2">No</th>
              <th className="px-4 py-2">Nama Pengguna</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">Terakhir Login</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {hasil.data.map((akun, i) => (
              <BarisAkun
                key={akun.id}
                nomor={nomorAwal + i + 1}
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

function BarisAkun({ nomor, akun, milikSaya, onEdit, onResetPassword }: PropsAkun & { nomor: number }) {
  const sel = 'bg-muted px-4 py-3.5 align-middle'

  return (
    <tr>
      <td className={`${sel} rounded-l-xl text-muted-foreground`}>{String(nomor).padStart(2, '0')}</td>
      <td className={sel}>
        <div className="flex items-center gap-3">
          <span className="w-7 shrink-0 font-semibold">{inisial(akun.nama)}</span>
          <NamaAkun akun={akun} milikSaya={milikSaya} />
        </div>
      </td>
      <td className={sel}>{LABEL_ROLE[akun.role]}</td>
      <td className={`${sel} text-xs text-muted-foreground`}>{teksTerakhirLogin(akun)}</td>
      <td className={sel}>
        <StatusBadge aktif={akun.status === 'AKTIF'} />
      </td>
      <td className={`${sel} rounded-r-xl`}>
        <div className="flex justify-end gap-2">
          <TombolAksi onEdit={onEdit} onResetPassword={onResetPassword} />
        </div>
      </td>
    </tr>
  )
}

function KartuAkunHP({ akun, milikSaya, onEdit, onResetPassword }: PropsAkun) {
  return (
    <li className="space-y-3 rounded-xl bg-muted p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <NamaAkun akun={akun} milikSaya={milikSaya} />
        <StatusBadge aktif={akun.status === 'AKTIF'} />
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{LABEL_ROLE[akun.role]}</span> • Login terakhir: {teksTerakhirLogin(akun)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <TombolAksi onEdit={onEdit} onResetPassword={onResetPassword} />
      </div>
    </li>
  )
}

function NamaAkun({ akun, milikSaya }: { akun: Akun; milikSaya: boolean }) {
  const subJudul = [akun.identitas, ...akun.keterangan].join(' • ')
  return (
    <div className="min-w-0">
      <p className="font-semibold">
        {akun.nama}
        {milikSaya && <span className="ml-2 rounded bg-badge-aktif px-1.5 py-0.5 text-[10px] font-semibold text-badge-aktif-foreground">Anda</span>}
      </p>
      <p className="truncate text-xs text-muted-foreground">{subJudul}</p>
    </div>
  )
}

function TombolAksi({ onEdit, onResetPassword }: { onEdit: () => void; onResetPassword: () => void }) {
  return (
    <>
      <Button variant="outline" size="sm" className="bg-card" onClick={onEdit}>
        <Pencil className="size-3.5" />
        Edit
      </Button>
      <Button variant="outline" size="sm" className="bg-card" onClick={onResetPassword}>
        <RotateCcw className="size-3.5" />
        Reset Password
      </Button>
    </>
  )
}

function teksTerakhirLogin(akun: Akun): string {
  return akun.terakhirLogin ? formatWaktuRelatif(akun.terakhirLogin) : 'Belum pernah'
}

function KotakPesan({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl bg-muted px-4 py-12 text-center text-sm">{children}</div>
}
