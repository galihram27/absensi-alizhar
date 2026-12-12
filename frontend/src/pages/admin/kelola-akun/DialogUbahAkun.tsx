import { useEffect, useId, useState } from 'react'
import { CircleAlert, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { BagianForm, DialogKerangka } from '@/components/bersama/DialogKerangka'
import { DialogKonfirmasi } from '@/components/bersama/DialogKonfirmasi'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { formatWaktuRelatif, inisial } from '@/lib/format'
import { cn } from '@/lib/utils'
import { hapus, LABEL_ROLE, ubah, type Akun, type StatusAkun } from '@/services/akunService'

type Props = {
  /** null = dialog tertutup */
  akun: Akun | null
  /** Akun admin yang sedang login (tidak boleh menonaktifkan/menghapus dirinya sendiri). */
  idAkunSaya: number | undefined
  onTutup: () => void
  onBerubah: () => void
}

const PILIHAN_STATUS: { status: StatusAkun; label: string; keterangan: string }[] = [
  { status: 'AKTIF', label: 'Aktif', keterangan: 'Bisa login seperti biasa.' },
  { status: 'NONAKTIF', label: 'Nonaktif', keterangan: 'Tidak bisa login; data tetap tersimpan.' },
]

// TODO(desain): modal Edit akun belum ada di mockup (Pertanyaan Terbuka #8).
export function DialogUbahAkun({ akun, idAkunSaya, onTutup, onBerubah }: Props) {
  const id = useId()
  const [username, setUsername] = useState('')
  const [status, setStatus] = useState<StatusAkun>('AKTIF')
  const [error, setError] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false)
  const [menghapus, setMenghapus] = useState(false)

  useEffect(() => {
    if (!akun) return
    setUsername(akun.username ?? '')
    setStatus(akun.status)
    setError('')
  }, [akun])

  const akunSendiri = akun !== null && akun.id === idAkunSaya
  const pakaiUsername = akun?.role !== 'ORANG_TUA'

  function tutup() {
    if (menyimpan) return
    onTutup()
  }

  async function simpan() {
    if (!akun) return
    setError('')
    if (pakaiUsername && username.trim().length < 3) return setError('Username minimal 3 karakter.')

    setMenyimpan(true)
    try {
      await ubah(akun.id, { username: pakaiUsername ? username.trim() : undefined, status })
      toast.success('Akun berhasil diperbarui.')
      onBerubah()
      onTutup()
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan perubahan akun.'))
    } finally {
      setMenyimpan(false)
    }
  }

  async function hapusAkun() {
    if (!akun) return
    setMenghapus(true)
    try {
      await hapus(akun.id)
      toast.success('Akun berhasil dihapus.')
      setKonfirmasiHapus(false)
      onBerubah()
      onTutup()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus akun.'))
    } finally {
      setMenghapus(false)
    }
  }

  return (
    <>
      <DialogKerangka
        terbuka={akun !== null}
        onTutup={tutup}
        judul="Ubah Akun"
        deskripsi={akun ? `${akun.nama}, ${LABEL_ROLE[akun.role]}` : ''}
        ikon={
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {inisial(akun?.nama ?? '')}
          </span>
        }
        infoKepala={
          akun && (
            <p className="text-xs text-muted-foreground">
              Terakhir login: {akun.terakhirLogin ? formatWaktuRelatif(akun.terakhirLogin) : 'belum pernah'}
              {akun.harusGantiPassword && <span className="block">Menunggu pengguna mengganti password sementara.</span>}
            </p>
          )
        }
        footer={
          <>
            <Button
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setKonfirmasiHapus(true)}
              disabled={akunSendiri}
              title={akunSendiri ? 'Anda tidak dapat menghapus akun Anda sendiri.' : undefined}
            >
              <Trash2 className="size-4" />
              Hapus Akun
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={tutup} disabled={menyimpan}>
                Batal
              </Button>
              <Button onClick={() => void simpan()} disabled={menyimpan}>
                {menyimpan && <Loader2 className="size-4 animate-spin" />}
                Simpan
              </Button>
            </div>
          </>
        }
      >
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-badge-bahaya px-3 py-2.5 text-sm text-badge-bahaya-foreground">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        <BagianForm nomor={1} judul="Identitas Login">
          {pakaiUsername ? (
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-username`}>Username</Label>
              <Input
                id={`${id}-username`}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className="h-11 rounded-lg tabular-nums"
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">3–50 karakter: huruf kecil, angka, titik, garis bawah, atau strip.</p>
            </div>
          ) : (
            <div className="rounded-lg bg-muted/60 px-3 py-3 text-sm">
              Login memakai NIK <span className="tabular-nums font-medium">{akun?.nikTersamar}</span>.
              <span className="mt-0.5 block text-xs text-muted-foreground">NIK diubah melalui menu Data Orang Tua.</span>
            </div>
          )}
        </BagianForm>

        <BagianForm nomor={2} judul="Status Akun">
          <div role="radiogroup" aria-label="Status akun" className="grid gap-3 sm:grid-cols-2">
            {PILIHAN_STATUS.map((p) => {
              const terkunci = akunSendiri && p.status === 'NONAKTIF'
              return (
                <button
                  key={p.status}
                  type="button"
                  role="radio"
                  aria-checked={status === p.status}
                  disabled={terkunci}
                  onClick={() => setStatus(p.status)}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                    status === p.status ? 'border-primary bg-badge-aktif/50' : 'border-border hover:bg-muted/60',
                  )}
                >
                  <span className="block font-semibold">{p.label}</span>
                  <span className="block text-xs text-muted-foreground">{p.keterangan}</span>
                </button>
              )
            })}
          </div>
          {akunSendiri && <p className="mt-2 text-xs text-muted-foreground">Ini akun Anda sendiri, jadi tidak dapat dinonaktifkan atau dihapus.</p>}
        </BagianForm>
      </DialogKerangka>

      <DialogKonfirmasi
        terbuka={konfirmasiHapus}
        judul="Hapus akun?"
        pesan={
          <>
            Akun login <strong>{akun?.nama}</strong> akan dihapus.{' '}
            {akun?.role === 'ADMIN'
              ? 'Data admin ini ikut terhapus.'
              : 'Data guru/orang tuanya tetap tersimpan dan akun bisa dibuat ulang nanti.'}{' '}
            Tindakan ini tidak dapat dibatalkan.
          </>
        }
        labelAksi="Hapus Akun"
        berbahaya
        memproses={menghapus}
        onKonfirmasi={() => void hapusAkun()}
        onBatal={() => setKonfirmasiHapus(false)}
      />
    </>
  )
}
