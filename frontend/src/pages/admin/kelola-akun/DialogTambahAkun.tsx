import { useId, useState, type ReactNode } from 'react'
import { CircleAlert, GraduationCap, KeyRound, Loader2, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { BagianForm, DialogKerangka } from '@/components/bersama/DialogKerangka'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Role } from '@/services/authService'
import { buat, type InputBuatAkun, type Kandidat } from '@/services/akunService'
import { PilihKandidat } from './PilihKandidat'

const PILIHAN_ROLE: { role: Role; label: string; keterangan: string; ikon: ReactNode }[] = [
  { role: 'GURU', label: 'Guru', keterangan: 'Guru dari data sekolah', ikon: <GraduationCap className="size-5" /> },
  { role: 'ORANG_TUA', label: 'Orang Tua', keterangan: 'Login memakai NIK', ikon: <Users className="size-5" /> },
  { role: 'ADMIN', label: 'Admin', keterangan: 'Tata usaha sekolah', ikon: <ShieldCheck className="size-5" /> },
]

/** Usulan username dari nama: "Budi Santoso, S.Pd." → "budi.santoso". */
function usulanUsername(nama: string): string {
  return (nama.split(',')[0] ?? '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.')
}

type Props = {
  terbuka: boolean
  onTutup: () => void
  /** Dipanggil setelah akun dibuat, membawa password sementara & cara login untuk ditampilkan. */
  onTersimpan: (hasil: { passwordSementara: string; caraLogin: string }) => void
}

// TODO(desain): form "Tambah Akun Baru" belum ada di mockup (Pertanyaan Terbuka #8).
export function DialogTambahAkun({ terbuka, onTutup, onTersimpan }: Props) {
  const id = useId()
  const [role, setRole] = useState<Role>('GURU')
  const [kandidat, setKandidat] = useState<Kandidat | null>(null)
  const [nama, setNama] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  function kosongkan() {
    setKandidat(null)
    setNama('')
    setUsername('')
    setError('')
  }

  function tutup() {
    if (menyimpan) return
    kosongkan()
    setRole('GURU')
    onTutup()
  }

  function gantiRole(roleBaru: Role) {
    setRole(roleBaru)
    kosongkan()
  }

  function pilihKandidat(k: Kandidat) {
    setKandidat(k)
    if (role === 'GURU') setUsername(usulanUsername(k.nama))
  }

  /** Susun data kiriman sesuai role; mengembalikan pesan error bila ada isian yang kurang. */
  function susunInput(): InputBuatAkun | string {
    if (role === 'ORANG_TUA') {
      return kandidat ? { role, idOrangTua: kandidat.id } : 'Pilih orang tua terlebih dahulu.'
    }
    if (username.trim().length < 3) return 'Username minimal 3 karakter.'
    if (role === 'GURU') {
      return kandidat ? { role, idGuru: kandidat.id, username: username.trim() } : 'Pilih guru terlebih dahulu.'
    }
    return nama.trim() ? { role: 'ADMIN', nama: nama.trim(), username: username.trim() } : 'Nama admin wajib diisi.'
  }

  async function simpan() {
    setError('')
    const input = susunInput()
    if (typeof input === 'string') return setError(input)

    setMenyimpan(true)
    try {
      const hasil = await buat(input)
      const caraLogin = input.role === 'ORANG_TUA' ? 'NIK orang tua yang terdaftar' : `username "${input.username}"`
      kosongkan()
      setRole('GURU')
      onTersimpan({ passwordSementara: hasil.passwordSementara, caraLogin })
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal membuat akun.'))
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <DialogKerangka
      terbuka={terbuka}
      onTutup={tutup}
      judul="Tambah Akun Baru"
      deskripsi="Buat akun login untuk guru, orang tua, atau admin."
      ikon={
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-badge-aktif text-primary">
          <UserPlus className="size-5" />
        </span>
      }
      footer={
        <>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <KeyRound className="size-3.5" />
            Password sementara dibuat otomatis.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={tutup} disabled={menyimpan}>
              Batal
            </Button>
            <Button onClick={() => void simpan()} disabled={menyimpan}>
              {menyimpan && <Loader2 className="size-4 animate-spin" />}
              Buat Akun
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

      <BagianForm nomor={1} judul="Jenis Akun">
        <div role="radiogroup" aria-label="Jenis akun" className="grid gap-3 sm:grid-cols-3">
          {PILIHAN_ROLE.map((p) => (
            <button
              key={p.role}
              type="button"
              role="radio"
              aria-checked={role === p.role}
              onClick={() => gantiRole(p.role)}
              className={cn(
                'flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors',
                role === p.role ? 'border-primary bg-badge-aktif/50' : 'border-border hover:bg-muted/60',
              )}
            >
              <span className={cn('inline-flex size-9 items-center justify-center rounded-lg', role === p.role ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                {p.ikon}
              </span>
              <span>
                <span className="block font-semibold">{p.label}</span>
                <span className="block text-xs text-muted-foreground">{p.keterangan}</span>
              </span>
            </button>
          ))}
        </div>
      </BagianForm>

      {role === 'GURU' && (
        <>
          <BagianForm nomor={2} judul="Pilih Guru" deskripsi="Hanya guru yang belum memiliki akun.">
            <PilihKandidat role="GURU" terpilih={kandidat} onPilih={pilihKandidat} />
          </BagianForm>
          <BagianForm nomor={3} judul="Username Login">
            <IsianUsername id={`${id}-username`} nilai={username} onUbah={setUsername} />
          </BagianForm>
        </>
      )}

      {role === 'ORANG_TUA' && (
        <BagianForm nomor={2} judul="Pilih Orang Tua" deskripsi="Hanya orang tua yang belum memiliki akun dan sudah terhubung ke anak.">
          <PilihKandidat role="ORANG_TUA" terpilih={kandidat} onPilih={pilihKandidat} />
          <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
            Orang tua login memakai <strong>NIK</strong> yang terdaftar di Data Orang Tua, tanpa username.
          </p>
        </BagianForm>
      )}

      {role === 'ADMIN' && (
        <BagianForm nomor={2} judul="Data Admin">
          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-nama`}>
                Nama lengkap <span className="text-destructive">*</span>
              </Label>
              <Input id={`${id}-nama`} value={nama} onChange={(e) => setNama(e.target.value)} className="h-11 rounded-lg" />
            </div>
            <IsianUsername id={`${id}-username`} nilai={username} onUbah={setUsername} />
          </div>
        </BagianForm>
      )}
    </DialogKerangka>
  )
}

function IsianUsername({ id, nilai, onUbah }: { id: string; nilai: string; onUbah: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        Username <span className="text-destructive">*</span>
      </Label>
      <Input
        id={id}
        value={nilai}
        onChange={(e) => onUbah(e.target.value.toLowerCase())}
        placeholder="mis. budi.santoso"
        className="h-11 rounded-lg tabular-nums"
        autoComplete="off"
      />
      <p className="text-xs text-muted-foreground">3–50 karakter: huruf kecil, angka, titik, garis bawah, atau strip.</p>
    </div>
  )
}
