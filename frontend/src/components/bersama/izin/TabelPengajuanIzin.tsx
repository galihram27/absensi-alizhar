import { FileCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTanggalPendek } from '@/lib/format'
import type { PengajuanIzin } from '@/services/izinService'
import { BadgeStatusIzin } from './BadgeStatusIzin'
import { LABEL_JENIS_IZIN, periodeIzin } from './izin'
import { TautanLampiran } from './TautanLampiran'

type Props<T extends PengajuanIzin> = {
  /** null = masih memuat. */
  data: T[] | null
  offset: number
  onTinjau: (pengajuan: T) => void
  /** Teks tombol aksi per baris, mis. "Tinjau" untuk yang masih menunggu. */
  labelAksi: (pengajuan: T) => string
  /** Baris yang menunggu keputusan pengguna ini diberi tombol hijau; bawaan: semua yang MENUNGGU. */
  perluTindakan?: (pengajuan: T) => boolean
  /** Tampilkan kolom wali kelas (halaman admin). */
  tampilkanWali?: boolean
}

/** Tabel daftar pengajuan izin (gaya tabel Guru Ampu), dipakai wali kelas & admin. */
export function TabelPengajuanIzin<T extends PengajuanIzin>(props: Props<T>) {
  const { data } = props
  if (data === null) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <FileCheck className="size-10 opacity-60" />
        Belum ada pengajuan izin dengan status ini.
      </div>
    )
  }

  // Di HP tabel 8 kolom harus digeser dan kolom Status/Aksi tersembunyi, jadi tiap pengajuan ditampilkan sebagai kartu.
  return (
    <>
      <ul className="space-y-3 md:hidden">
        {data.map((p) => (
          <KartuPengajuanHP key={p.id} pengajuan={p} {...props} />
        ))}
      </ul>
      <div className="hidden md:block">
        <TabelLayarLebar {...props} data={data} />
      </div>
    </>
  )
}

function TabelLayarLebar<T extends PengajuanIzin>({
  data,
  offset,
  onTinjau,
  labelAksi,
  perluTindakan = (p) => p.status === 'MENUNGGU',
  tampilkanWali = false,
}: Props<T> & { data: T[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[58rem] border-separate border-spacing-y-2 text-sm">
        <thead>
          <tr className="text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="px-4 py-1">No</th>
            <th className="px-3 py-1">Siswa</th>
            <th className="px-3 py-1">Jenis &amp; Periode</th>
            <th className="px-3 py-1">Alasan</th>
            {tampilkanWali && <th className="px-3 py-1">Wali Kelas</th>}
            <th className="px-3 py-1">Diajukan</th>
            <th className="px-3 py-1">Status</th>
            <th className="px-4 py-1 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p, i) => (
            <tr key={p.id} className="bg-muted">
              <td className="rounded-l-xl px-4 py-3 text-muted-foreground">{String(offset + i + 1).padStart(2, '0')}</td>
              <td className="px-3 py-3">
                <p className="font-semibold">{p.murid.nama}</p>
                <p className="text-xs text-muted-foreground">
                  NIS {p.murid.nis} • Kelas {p.murid.kelas}
                </p>
              </td>
              <td className="px-3 py-3">
                <p className="font-medium">{LABEL_JENIS_IZIN[p.jenis]}</p>
                <p className="text-xs text-muted-foreground">
                  {periodeIzin(p)} • {p.jumlahHari} hari
                </p>
              </td>
              <td className="max-w-64 px-3 py-3">
                <p className="truncate" title={p.alasan}>
                  {p.alasan}
                </p>
                <TautanLampiran pengajuan={p} />
              </td>
              {tampilkanWali && <td className="px-3 py-3">{p.waliKelas ?? <span className="text-muted-foreground">–</span>}</td>}
              <td className="px-3 py-3 whitespace-nowrap">{formatTanggalPendek(p.diajukanPada)}</td>
              <td className="px-3 py-3">
                <BadgeStatusIzin status={p.status} />
              </td>
              <td className="rounded-r-xl px-4 py-3 text-right">
                <Button
                  size="sm"
                  variant={perluTindakan(p) ? 'default' : 'outline'}
                  className="rounded-lg"
                  onClick={() => onTinjau(p)}
                >
                  {labelAksi(p)}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function KartuPengajuanHP<T extends PengajuanIzin>({
  pengajuan: p,
  onTinjau,
  labelAksi,
  perluTindakan = (p) => p.status === 'MENUNGGU',
  tampilkanWali = false,
}: Props<T> & { pengajuan: T }) {
  return (
    <li className="space-y-3 rounded-xl bg-muted p-4 text-sm">
      <div className="space-y-1">
        <BadgeStatusIzin status={p.status} />
        <p className="font-semibold">{p.murid.nama}</p>
        <p className="text-xs text-muted-foreground">
          NIS {p.murid.nis} • Kelas {p.murid.kelas}
        </p>
      </div>

      <div>
        <p className="font-medium">{LABEL_JENIS_IZIN[p.jenis]}</p>
        <p className="text-xs text-muted-foreground">
          {periodeIzin(p)} • {p.jumlahHari} hari
        </p>
      </div>

      <div>
        <p className="font-semibold">Alasan:</p>
        <p className="line-clamp-2">{p.alasan}</p>
        <TautanLampiran pengajuan={p} />
      </div>

      <p className="text-xs text-muted-foreground">
        Diajukan {formatTanggalPendek(p.diajukanPada)}
        {tampilkanWali && <> • Wali kelas: {p.waliKelas ?? '–'}</>}
      </p>

      <Button variant={perluTindakan(p) ? 'default' : 'outline'} className="w-full rounded-lg" onClick={() => onTinjau(p)}>
        {labelAksi(p)}
      </Button>
    </li>
  )
}
