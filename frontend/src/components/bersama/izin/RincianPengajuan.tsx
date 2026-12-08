import type { ReactNode } from 'react'
import { formatJam, formatTanggalPanjang } from '@/lib/format'
import type { PengajuanIzin } from '@/services/izinService'
import { BadgeStatusIzin } from './BadgeStatusIzin'
import { LABEL_JENIS_IZIN, periodeIzin } from './izin'
import { TautanLampiran } from './TautanLampiran'

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium">{children}</dd>
    </div>
  )
}

/** Isi detail satu pengajuan (dipakai dialog orang tua, wali kelas, dan admin). */
export function RincianPengajuan({ pengajuan }: { pengajuan: PengajuanIzin }) {
  const v = pengajuan.verifikasi
  return (
    <div className="space-y-4">
      <dl className="divide-y divide-border">
        <Baris label="Siswa">
          {pengajuan.murid.nama}
          <span className="block text-xs font-normal text-muted-foreground">
            NIS {pengajuan.murid.nis} • Kelas {pengajuan.murid.kelas}
          </span>
        </Baris>
        <Baris label="Jenis">{LABEL_JENIS_IZIN[pengajuan.jenis]}</Baris>
        <Baris label="Periode">
          {periodeIzin(pengajuan)} <span className="font-normal text-muted-foreground">({pengajuan.jumlahHari} hari)</span>
        </Baris>
        <Baris label="Alasan">
          <span className="font-normal whitespace-pre-line">{pengajuan.alasan}</span>
        </Baris>
        <Baris label="Lampiran">
          <TautanLampiran pengajuan={pengajuan} className="text-sm" />
        </Baris>
        <Baris label="Diajukan">
          {formatTanggalPanjang(pengajuan.diajukanPada)}, {formatJam(pengajuan.diajukanPada)} WIB
          <span className="block text-xs font-normal text-muted-foreground">oleh {pengajuan.orangTua}</span>
        </Baris>
        <Baris label="Status">
          <BadgeStatusIzin status={pengajuan.status} />
        </Baris>
      </dl>

      {v && (
        <div className="rounded-xl bg-muted/60 p-4 text-sm">
          <p className="font-semibold">Catatan Verifikasi</p>
          <p className="mt-1 whitespace-pre-line">{v.catatan ?? 'Tidak ada catatan.'}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {v.oleh ?? 'Verifikator'} • {formatTanggalPanjang(v.pada)}, {formatJam(v.pada)} WIB
          </p>
        </div>
      )}
    </div>
  )
}
