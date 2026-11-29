import { useEffect, useState } from 'react'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/api'
import { formatNoHp, LABEL_HUBUNGAN, LABEL_JENIS_KELAMIN } from '@/lib/format'
import { detailMurid, type DetailMurid } from '@/services/dataSekolahService'

// TODO(desain): dialog detail siswa belum ada di mockup; data hanya bisa dilihat (sumbernya sinkronisasi).
export function DialogDetailSiswa({ idMurid, onTutup }: { idMurid: number | null; onTutup: () => void }) {
  const [data, setData] = useState<DetailMurid | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (idMurid === null) return
    let masihAktif = true
    setData(null)
    setError('')
    detailMurid(idMurid)
      .then((hasil) => masihAktif && setData(hasil))
      .catch((err) => masihAktif && setError(getErrorMessage(err, 'Gagal memuat detail siswa.')))
    return () => {
      masihAktif = false
    }
  }, [idMurid])

  return (
    <Dialog open={idMurid !== null} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Detail Siswa</DialogTitle>
          <DialogDescription>Data berasal dari sinkronisasi data sekolah dan tidak dapat diubah di sini.</DialogDescription>
        </DialogHeader>

        {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {!error && !data && <Skeleton className="h-48 w-full" />}
        {data && <IsiDetail data={data} />}
      </DialogContent>
    </Dialog>
  )
}

function IsiDetail({ data }: { data: DetailMurid }) {
  return (
    <div className="space-y-5 text-sm">
      <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2.5">
        <dt className="text-muted-foreground">Nama</dt>
        <dd className="font-semibold">{data.nama}</dd>
        <dt className="text-muted-foreground">NIS</dt>
        <dd>{data.nis}</dd>
        <dt className="text-muted-foreground">Jenis Kelamin</dt>
        <dd>{data.jenisKelamin ? LABEL_JENIS_KELAMIN[data.jenisKelamin] : '-'}</dd>
        <dt className="text-muted-foreground">Kelas</dt>
        <dd>{data.kelas}</dd>
        <dt className="text-muted-foreground">Wali Kelas</dt>
        <dd>{data.waliKelas ?? '-'}</dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <StatusBadge aktif={data.aktif} />
        </dd>
      </dl>

      <div>
        <p className="mb-2 font-semibold">Orang Tua / Wali Terhubung</p>
        {data.orangTua.length === 0 ? (
          <p className="rounded-lg bg-muted px-3 py-3 text-muted-foreground">Belum ada orang tua yang terhubung.</p>
        ) : (
          <ul className="space-y-2">
            {data.orangTua.map((ortu) => (
              <li key={ortu.id} className="rounded-lg bg-muted px-3 py-2.5">
                <p className="font-medium">
                  {ortu.nama}
                  {ortu.hubungan && <span className="font-normal text-muted-foreground"> • {LABEL_HUBUNGAN[ortu.hubungan]}</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatNoHp(ortu.noHp)}
                  {ortu.email && ` • ${ortu.email}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
