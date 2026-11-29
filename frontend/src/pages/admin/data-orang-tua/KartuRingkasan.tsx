import { MessageSquareText, Users } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { DaftarOrangTua } from '@/services/orangTuaService'

/** Dua kartu KPI di atas tabel: "Total Wali Murid" & "Terhubung WhatsApp". */
export function KartuRingkasan({ ringkasan }: { ringkasan: DaftarOrangTua['ringkasan'] | null }) {
  return (
    <div className="mb-6 grid gap-5 md:grid-cols-2">
      <section className="rounded-xl border-t-8 border-accent-green bg-card p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <p className="font-medium">Total Wali Murid</p>
          <span className="inline-flex size-10 items-center justify-center rounded-lg bg-badge-aktif text-badge-aktif-foreground">
            <Users className="size-5" />
          </span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          {ringkasan ? (
            <p className="text-4xl font-semibold">{ringkasan.total.toLocaleString('id-ID')}</p>
          ) : (
            <Skeleton className="h-10 w-24" />
          )}
          {/* TODO(desain): arti "x% Terdaftar" (Pertanyaan Terbuka #7) — sementara = persen yang sudah punya akun login. */}
          {ringkasan && (
            <span
              className="rounded-full bg-badge-aktif px-2.5 py-0.5 text-xs font-medium text-badge-aktif-foreground"
              title="Persentase orang tua yang sudah memiliki akun login"
            >
              {ringkasan.persenPunyaAkun}% Terdaftar
            </span>
          )}
        </div>
      </section>

      <section className="rounded-xl border-t-8 border-accent-purple bg-card p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <p className="font-medium">Terhubung WhatsApp</p>
          <span className="inline-flex size-10 items-center justify-center rounded-lg bg-badge-admin text-badge-admin-foreground">
            <MessageSquareText className="size-5" />
          </span>
        </div>
        {/* TODO(desain): "Terhubung WhatsApp" sementara = orang tua yang punya nomor HP. */}
        <div className="mt-3">
          {ringkasan ? (
            <p className="text-4xl font-semibold">{ringkasan.punyaWhatsapp.toLocaleString('id-ID')}</p>
          ) : (
            <Skeleton className="h-10 w-24" />
          )}
        </div>
      </section>
    </div>
  )
}
