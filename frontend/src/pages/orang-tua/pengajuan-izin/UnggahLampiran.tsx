import { useRef } from 'react'
import { Paperclip, Upload, X } from 'lucide-react'
import { formatUkuranFile } from '@/components/bersama/izin/izin'

export const TIPE_LAMPIRAN = ['application/pdf', 'image/jpeg', 'image/png']
export const UKURAN_MAKS_LAMPIRAN = 5 * 1024 * 1024

type Props = {
  file: File | null
  onPilih: (file: File) => void
  onHapus: () => void
  /** Teks di samping label, mis. "(opsional, JPG/PNG/PDF maks. 5 MB)". */
  keterangan: string
}

/** Kotak bergaris putus "Pilih file": pilih / ganti / hapus satu lampiran. */
export function UnggahLampiran({ file, onPilih, onHapus, keterangan }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  function saatDipilih(e: React.ChangeEvent<HTMLInputElement>) {
    const dipilih = e.target.files?.[0]
    if (dipilih) onPilih(dipilih)
    // Kosongkan agar memilih file yang sama lagi tetap memicu onChange.
    e.target.value = ''
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor="lampiran-izin" className="text-sm font-medium">
        Lampiran <span className="font-normal text-muted-foreground">{keterangan}</span>
      </label>
      <input
        id="lampiran-izin"
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="sr-only"
        onChange={saatDipilih}
      />

      {file ? (
        <div className="flex items-center gap-3 rounded-[10px] border border-dashed border-input px-3 py-2.5">
          <Paperclip className="size-4 shrink-0 text-muted-foreground" />
          <button type="button" onClick={() => inputRef.current?.click()} className="min-w-0 flex-1 text-left" title="Ganti file">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatUkuranFile(file.size)}</p>
          </button>
          <button
            type="button"
            onClick={onHapus}
            aria-label="Hapus lampiran"
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-input text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Upload className="size-4" />
          Pilih file
        </button>
      )}
    </div>
  )
}
