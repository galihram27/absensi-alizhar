import type { KehadiranAnak } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from '../bersama/BadgeKehadiran'
import { AvatarMurid, KartuMurid } from '../bersama/KartuMurid'
import { LegendaStatus } from '../bersama/LegendaStatus'

function teksTerpantau(data: KehadiranAnak) {
  if (!data.hariSekolah) return 'Bukan hari sekolah'
  return `Terpantau ${data.jumlahTercatat} dari ${data.jumlahSesi} jam pelajaran`
}

/** Kartu identitas murid + ringkasan hari terpilih (desktop: satu baris; mobile: kartu murid + kotak gerbang). */
export function BarisMurid({ data }: { data: KehadiranAnak }) {
  const { murid, gerbang } = data
  return (
    <>
      <section className="mb-6 hidden flex-wrap items-center justify-between gap-4 rounded-xl bg-card p-4 shadow-sm lg:flex">
        <div className="flex items-center gap-4">
          <AvatarMurid nama={murid.nama} />
          <div>
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">{murid.nama}</span>
              <span className="rounded-md border bg-muted px-2 py-0.5 text-xs font-medium">Kelas {murid.kelas}</span>
              <span className="text-muted-foreground">NIS: {murid.nis}</span>
              {gerbang && <span className="font-semibold text-status-terlambat-foreground">Tiba: {gerbang.jamTiba} WIB</span>}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {data.statusHarian && <BadgeKehadiran status={data.statusHarian} />}
              {teksTerpantau(data)}
            </p>
          </div>
        </div>
        <LegendaStatus judul="Kode warna:" className="rounded-xl border bg-muted/50 px-4 py-2.5" />
      </section>

      <div className="mb-4 space-y-4 lg:hidden">
        <KartuMurid murid={murid} kanan={data.statusHarian ? <BadgeKehadiran status={data.statusHarian} /> : undefined}>
          <div className={gerbang ? 'rounded-xl border border-status-terlambat/30 bg-status-terlambat/5 p-3' : 'rounded-xl border bg-muted/50 p-3'}>
            <p className="text-sm font-semibold">
              {gerbang ? <span className="text-status-terlambat-foreground">Tiba: {gerbang.jamTiba} WIB</span> : 'Tidak tercatat terlambat di gerbang'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{teksTerpantau(data)} • ketuk jam pelajaran untuk detail catatan</p>
          </div>
        </KartuMurid>
        <LegendaStatus className="rounded-xl bg-card px-4 py-3 shadow-sm" />
      </div>
    </>
  )
}
