import { FileCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { PengajuanIzin } from '@/services/izinService'
import { BadgeStatusIzin } from './BadgeStatusIzin'
import { formatDiajukan, LABEL_JENIS_IZIN, periodeIzin } from './izin'
import { TautanLampiran } from './TautanLampiran'

type Props<T extends PengajuanIzin> = {
  /** null = masih memuat. */
  data: T[] | null
  onTinjau: (pengajuan: T) => void
  /** Teks tombol aksi per baris, mis. "Tinjau" untuk yang masih menunggu. */
  labelAksi: (pengajuan: T) => string
  /** Baris yang menunggu keputusan pengguna ini diberi tombol hijau; bawaan: semua yang MENUNGGU. */
  perluTindakan?: (pengajuan: T) => boolean
  /** Tampilkan kolom wali kelas (halaman admin). */
  tampilkanWali?: boolean
  /** Kolom status hanya perlu di tab "Semua"; di tab lain statusnya sudah jelas dari tab. */
  tampilkanStatus?: boolean
}

/** Tabel daftar pengajuan izin, dipakai wali kelas & admin. Diletakkan di dalam kartu tanpa padding. */
export function TabelPengajuanIzin<T extends PengajuanIzin>(props: Props<T>) {
  const { data } = props
  if (data === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
        <FileCheck className="size-10 opacity-60" />
        Belum ada pengajuan izin dengan status ini.
      </div>
    )
  }

  // Di HP tabel harus digeser, jadi tiap pengajuan ditampilkan sebagai baris daftar.
  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {data.map((p) => (
          <BarisPengajuanHP key={p.id} pengajuan={p} {...props} />
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <TabelLayarLebar {...props} data={data} />
      </div>
    </>
  )
}

function TabelLayarLebar<T extends PengajuanIzin>({
  data,
  onTinjau,
  labelAksi,
  perluTindakan = (p) => p.status === 'MENUNGGU',
  tampilkanWali = false,
  tampilkanStatus = false,
}: Props<T> & { data: T[] }) {
  return (
    <table className="w-full min-w-[52rem] text-sm">
      <thead>
        <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
          <th className="px-5 py-2.5 font-semibold">Siswa</th>
          <th className="px-4 py-2.5 font-semibold">Jenis</th>
          <th className="px-4 py-2.5 font-semibold">Tanggal</th>
          <th className="px-4 py-2.5 font-semibold">Alasan</th>
          {tampilkanWali && <th className="px-4 py-2.5 font-semibold">Wali kelas</th>}
          <th className="px-4 py-2.5 font-semibold">Diajukan</th>
          {tampilkanStatus && <th className="px-4 py-2.5 font-semibold">Status</th>}
          <th className="px-5 py-2.5">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {data.map((p) => (
          <tr key={p.id}>
            <td className="px-5 py-3">
              <p className="font-semibold whitespace-nowrap">{p.murid.nama}</p>
              <p className="text-xs text-muted-foreground">{p.murid.kelas}</p>
            </td>
            <td className="px-4 py-3">{LABEL_JENIS_IZIN[p.jenis]}</td>
            <td className="px-4 py-3">
              {periodeIzin(p)} · {p.jumlahHari} hari
            </td>
            <td className="max-w-72 px-4 py-3">
              <p className="truncate" title={p.alasan}>
                {p.alasan}
              </p>
              {p.lampiran && <TautanLampiran pengajuan={p} className="text-muted-foreground" />}
            </td>
            {tampilkanWali && <td className="px-4 py-3">{p.waliKelas ?? <span className="text-muted-foreground">–</span>}</td>}
            <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDiajukan(p.diajukanPada)}</td>
            {tampilkanStatus && (
              <td className="px-4 py-3">
                <BadgeStatusIzin status={p.status} />
              </td>
            )}
            <td className="px-5 py-3 text-right">
              <Button size="sm" variant={perluTindakan(p) ? 'default' : 'outline'} className="h-8 rounded-lg" onClick={() => onTinjau(p)}>
                {labelAksi(p)}
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function BarisPengajuanHP<T extends PengajuanIzin>({
  pengajuan: p,
  onTinjau,
  labelAksi,
  perluTindakan = (p) => p.status === 'MENUNGGU',
  tampilkanWali = false,
  tampilkanStatus = false,
}: Props<T> & { pengajuan: T }) {
  return (
    <li className="space-y-2 px-5 py-3.5 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {p.murid.nama} <span className="font-normal text-muted-foreground">· {p.murid.kelas}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {LABEL_JENIS_IZIN[p.jenis]} · {periodeIzin(p)} · {p.jumlahHari} hari
          </p>
        </div>
        <Button size="sm" variant={perluTindakan(p) ? 'default' : 'outline'} className="h-8 shrink-0 rounded-lg" onClick={() => onTinjau(p)}>
          {labelAksi(p)}
        </Button>
      </div>
      <p className="line-clamp-2">{p.alasan}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {tampilkanStatus && <BadgeStatusIzin status={p.status} />}
        <span>Diajukan {formatDiajukan(p.diajukanPada)}</span>
        {tampilkanWali && <span>Wali kelas: {p.waliKelas ?? '–'}</span>}
        {p.lampiran && <TautanLampiran pengajuan={p} />}
      </div>
    </li>
  )
}
