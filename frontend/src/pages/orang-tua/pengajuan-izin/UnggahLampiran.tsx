import { useRef } from 'react'
import { Paperclip, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatUkuranFile } from '@/components/bersama/izin/izin'

export const TIPE_LAMPIRAN = ['application/pdf', 'image/jpeg', 'image/png']
export const UKURAN_MAKS_LAMPIRAN = 5 * 1024 * 1024

type Props = {
  file: File | null
  onPilih: (file: File) => void
  onHapus: () => void
  /** Teks bantuan di bawah, mis. "Wajib untuk sakit lebih dari 2 hari". */
  keterangan: string
  wajib: boolean
}

/** Kotak bergaris putus "Unggah Surat Keterangan": pilih / ganti / hapus satu file. */
export function UnggahLampiran({ file, onPilih, onHapus, keterangan, wajib }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  function bukaPemilih() {
    inputRef.current?.click()
  }

  function saatDipilih(e: React.ChangeEvent<HTMLInputElement>) {
    const dipilih = e.target.files?.[0]
    if (dipilih) onPilih(dipilih)
    // Kosongkan agar memilih file yang sama lagi tetap memicu onChange.
    e.target.value = ''
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="lampiran-izin" className="text-sm font-semibold">
          Unggah Surat Keterangan / Dokumen {wajib && <span className="text-destructive">*</span>}
        </label>
        <span className="text-xs text-muted-foreground">PDF, JPG, PNG maks. 5MB</span>
      </div>
      <input id="lampiran-izin" ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="sr-only" onChange={saatDipilih} />

      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-badge-aktif text-primary">
            <Paperclip className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{file.name}</p>
            <p className="text-xs text-muted-foreground">Lampiran siap dikirim • {formatUkuranFile(file.size)}</p>
          </div>
          <Button type="button" variant="outline" size="sm" className="rounded-lg bg-card" onClick={bukaPemilih}>
            Pilih File
          </Button>
          <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={onHapus}>
            Hapus
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={bukaPemilih}
          className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-4 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-badge-aktif text-primary">
            <Upload className="size-4" />
          </span>
          <span>
            <span className="block text-sm font-semibold">Ketuk untuk memilih file PDF, JPG, PNG maks. 5MB</span>
            <span className="block text-xs text-muted-foreground">{keterangan}</span>
          </span>
        </button>
      )}
    </div>
  )
}
