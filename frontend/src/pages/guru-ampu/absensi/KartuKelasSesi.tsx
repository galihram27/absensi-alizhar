import { BookOpen, Clock, Lock, MapPin, Users } from 'lucide-react'
import { formatRentangJam } from '@/lib/format'
import type { InfoSesi } from '@/services/guruAmpuService'

/** Kartu identitas sesi: kelas, sesi & jam, ruang, jumlah peserta. Gembok tampil bila absensi terkunci. */
export function KartuKelasSesi({ sesi, jumlahSiswa, terkunci }: { sesi: InfoSesi; jumlahSiswa: number; terkunci: boolean }) {
  const ruang = sesi.ruang.gedung ? `${sesi.ruang.nama} (${sesi.ruang.gedung})` : sesi.ruang.nama

  return (
    <section className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border-l-4 border-primary bg-card p-5 shadow-sm">
      <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-xl bg-badge-aktif text-primary">
        <BookOpen className="size-7" />
      </span>
      <div className="min-w-0 space-y-1">
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          Kelas {sesi.kelas.nama}
          <span className="text-base font-medium text-primary">• {sesi.mapel.nama}</span>
          {terkunci && <Lock className="size-4 text-muted-foreground" aria-label="Terkunci" />}
        </h2>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" />
            Sesi {sesi.sesiKe} • {formatRentangJam(sesi.jamMulai, sesi.jamSelesai)} (Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" />
            {ruang}
          </span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Users className="size-4" />
            {jumlahSiswa} Peserta Didik
          </span>
        </p>
      </div>
    </section>
  )
}
