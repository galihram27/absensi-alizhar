import type { ReactNode } from 'react'
import { GraduationCap, ShieldCheck, Users, UsersRound } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { DaftarAkun } from '@/services/akunService'

/** Empat kartu angka di atas tabel: Total Akun, Akun Guru, Orang Tua, Admin. */
export function KartuRingkasanAkun({ ringkasan }: { ringkasan: DaftarAkun['ringkasan'] | null }) {
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KartuAngka
        label="Total Akun"
        nilai={ringkasan?.total}
        ikon={
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-badge-aktif text-badge-aktif-foreground">
            <UsersRound className="size-6" />
          </span>
        }
      />
      <KartuAngka label="Akun Guru" nilai={ringkasan?.guru} ikon={<GraduationCap className="size-6" />} />
      <KartuAngka label="Orang Tua" nilai={ringkasan?.orangTua} ikon={<Users className="size-6" />} />
      <KartuAngka label="Admin" nilai={ringkasan?.admin} ikon={<ShieldCheck className="size-6" />} />
    </div>
  )
}

function KartuAngka({ label, nilai, ikon }: { label: string; nilai: number | undefined; ikon: ReactNode }) {
  return (
    <section className="flex items-center justify-between gap-3 rounded-xl bg-card p-5 shadow-sm">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        {nilai === undefined ? (
          <Skeleton className="mt-2 h-9 w-16" />
        ) : (
          <p className="mt-1 text-4xl font-semibold">{nilai.toLocaleString('id-ID')}</p>
        )}
      </div>
      <span className="text-foreground">{ikon}</span>
    </section>
  )
}
