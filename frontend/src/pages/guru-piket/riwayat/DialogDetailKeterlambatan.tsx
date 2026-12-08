import type { ReactNode } from 'react'
import { UserRound } from 'lucide-react'
import { DialogKerangka } from '@/components/bersama/DialogKerangka'
import { Button } from '@/components/ui/button'
import { formatJam, formatTanggalPanjang } from '@/lib/format'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { ChipTelat, ChipTindakLanjut } from '../bersama/ChipPiket'

const LABEL_STATUS = { SEDANG: 'Sedang pembinaan', SELESAI_MANUAL: 'Selesai, disubmit piket', SELESAI_OTOMATIS: 'Selesai otomatis' } as const

// TODO(desain): dialog detail riwayat keterlambatan belum ada di mockup.
export function DialogDetailKeterlambatan({ item, onTutup }: { item: ItemKeterlambatan | null; onTutup: () => void }) {
  return (
    <DialogKerangka
      terbuka={item !== null}
      onTutup={onTutup}
      judul={item?.nama ?? ''}
      deskripsi={item ? `NIS ${item.nis} • Kelas ${item.kelas}` : ''}
      ikon={
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
          <UserRound className="size-5" />
        </span>
      }
      footer={
        <Button variant="secondary" className="ml-auto" onClick={onTutup}>
          Tutup
        </Button>
      }
      className="sm:max-w-lg"
    >
      {item && (
        <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-sm">
          <Baris label="Tanggal">{formatTanggalPanjang(`${item.tanggal}T00:00:00+07:00`)}</Baris>
          <Baris label="Jam tiba">{item.jamDatang} WIB</Baris>
          <Baris label="Dicatat oleh">{item.guruPiket}</Baris>
          <Baris label="Pembinaan">
            {formatJam(item.pembinaanMulai)}–{formatJam(item.pembinaanDiselesaikanPada ?? item.pembinaanBerakhir)} WIB ({LABEL_STATUS[item.statusPembinaan]})
          </Baris>
          <Baris label="Akumulasi sebulan">
            <span className="flex flex-wrap gap-2">
              <ChipTelat jumlah={item.akumulasiBulanIni} tindakLanjut={item.tindakLanjut} />
              <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
            </span>
          </Baris>
          <Baris label="Catatan">{item.catatan ?? '–'}</Baris>
        </dl>
      )}
    </DialogKerangka>
  )
}

function Baris({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </>
  )
}
