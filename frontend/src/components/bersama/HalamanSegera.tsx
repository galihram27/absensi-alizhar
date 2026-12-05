import { Construction } from 'lucide-react'
import { PageHeader } from './PageHeader'

/** Isi sementara untuk halaman yang dikerjakan di fase berikutnya. */
export function HalamanSegera({ judul }: { judul: string }) {
  return (
    <>
      <PageHeader judul={judul} tampilkanTanggal />
      <div className="flex flex-col items-center gap-3 rounded-xl bg-card px-6 py-16 text-center shadow-sm">
        <Construction className="size-10 text-muted-foreground" />
        <p className="font-semibold">Halaman ini belum ada</p>
      </div>
    </>
  )
}
