import { CalendarX2, ShieldCheck } from 'lucide-react'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { JudulKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import type { SesiGuru } from '@/services/guruAmpuService'
import { BarisSesi } from './BarisSesi'

type Props = {
  judul: string
  subjudul: string
  /** null = masih memuat. */
  sesi: SesiGuru[] | null
  hariIni: string
  pesanKosong: string
  tampilkanNomorSesi?: boolean
  tampilkanHari?: boolean
}

/** Kartu "Jadwal Pelajaran Hari Ini": daftar sesi + chip pekan + catatan di bawah. */
export function KartuDaftarSesi({ judul, subjudul, sesi, hariIni, pesanKosong, tampilkanNomorSesi, tampilkanHari }: Props) {
  const tahunAjaran = useTahunAjaran()

  return (
    <Kartu>
      <JudulKartu judul={judul} subjudul={subjudul} kanan={tahunAjaran?.pekanKe ? <ChipPekan pekanKe={tahunAjaran.pekanKe} /> : null} />

      <div className="space-y-3">
        {sesi === null && [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        {sesi?.length === 0 && <KosongSesi pesan={pesanKosong} />}
        {sesi?.map((s) => (
          <BarisSesi
            key={`${s.idJadwal}-${s.tanggal}`}
            sesi={s}
            hariIni={hariIni}
            tampilkanNomorSesi={tampilkanNomorSesi}
            tampilkanHari={tampilkanHari}
          />
        ))}
      </div>

      {/* TODO(desain): mockup menyebut "Notifikasi WhatsApp Orang Tua"; saat ini notifikasi hanya di aplikasi (Pertanyaan Terbuka #13). */}
      <p className="mt-5 flex items-start gap-3 rounded-xl bg-surface p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>
          Presensi mata pelajaran terhubung langsung dengan <strong className="text-foreground">Piket Kedisiplinan</strong> dan{' '}
          <strong className="text-foreground">notifikasi orang tua</strong>. Mohon pastikan absensi disubmit sebelum sesi berakhir.
        </span>
      </p>
    </Kartu>
  )
}

function ChipPekan({ pekanKe }: { pekanKe: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-aktif px-2.5 py-0.5 text-xs font-medium text-badge-aktif-foreground">
      <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
      Pekan Ke-{pekanKe}
    </span>
  )
}

function KosongSesi({ pesan }: { pesan: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl bg-muted py-10 text-center text-sm text-muted-foreground">
      <CalendarX2 className="size-10 opacity-60" />
      {pesan}
    </div>
  )
}
