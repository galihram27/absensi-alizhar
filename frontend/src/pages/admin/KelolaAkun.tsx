import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { DialogKonfirmasi } from '@/components/bersama/DialogKonfirmasi'
import { DialogPasswordSementara } from '@/components/bersama/DialogPasswordSementara'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TabGaris, type ItemTab } from '@/components/bersama/TabGaris'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import type { Role } from '@/services/authService'
import { daftar, resetPassword, type Akun, type DaftarAkun, type StatusAkun } from '@/services/akunService'
import { DialogTambahAkun } from './kelola-akun/DialogTambahAkun'
import { DialogUbahAkun } from './kelola-akun/DialogUbahAkun'
import { TabelAkun } from './kelola-akun/TabelAkun'

const AKUN_PER_HALAMAN = 10
const JEDA_PENCARIAN_MS = 300
// Daftar akun dimuat ulang tiap 60 detik (tanpa WebSocket).
const INTERVAL_MUAT_ULANG_MS = 60_000
const SEMUA = 'semua'

type PasswordUntukDitampilkan = { password: string; caraLogin: string }

/** Tab peran beserta jumlah akunnya (dari ringkasan backend). */
function tabPeran(ringkasan: DaftarAkun['ringkasan'] | undefined): ItemTab<string>[] {
  return [
    { nilai: SEMUA, label: 'Semua', jumlah: ringkasan?.total },
    { nilai: 'GURU', label: 'Guru', jumlah: ringkasan?.guru },
    { nilai: 'ORANG_TUA', label: 'Orang tua', jumlah: ringkasan?.orangTua },
    { nilai: 'ADMIN', label: 'Admin', jumlah: ringkasan?.admin },
  ]
}

export default function KelolaAkun() {
  const { user } = useAuth()
  const [pencarian, setPencarian] = useState('')
  const [pencarianAktif, setPencarianAktif] = useState('')
  const [role, setRole] = useState<string>(SEMUA)
  const [status, setStatus] = useState<string>(SEMUA)
  const [halaman, setHalaman] = useState(1)
  const [hasil, setHasil] = useState<DaftarAkun | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState('')

  const [dialogTambahTerbuka, setDialogTambahTerbuka] = useState(false)
  const [akunDiubah, setAkunDiubah] = useState<Akun | null>(null)
  const [akunDireset, setAkunDireset] = useState<Akun | null>(null)
  const [mereset, setMereset] = useState(false)
  const [passwordBaru, setPasswordBaru] = useState<PasswordUntukDitampilkan | null>(null)

  // Tunda pencarian sebentar supaya tidak memanggil API di setiap ketikan.
  useEffect(() => {
    const idJeda = window.setTimeout(() => setPencarianAktif(pencarian.trim()), JEDA_PENCARIAN_MS)
    return () => window.clearTimeout(idJeda)
  }, [pencarian])

  // Ganti filter → kembali ke halaman 1.
  useEffect(() => {
    setHalaman(1)
  }, [pencarianAktif, role, status])

  const muat = useCallback(async () => {
    setMemuat(true)
    setError('')
    try {
      const data = await daftar({
        search: pencarianAktif,
        role: role === SEMUA ? undefined : (role as Role),
        status: status === SEMUA ? undefined : (status as StatusAkun),
        page: halaman,
        limit: AKUN_PER_HALAMAN,
      })
      setHasil(data)
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat daftar akun.'))
    } finally {
      setMemuat(false)
    }
  }, [pencarianAktif, role, status, halaman])

  useEffect(() => {
    void muat()
    const idInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void muat()
    }, INTERVAL_MUAT_ULANG_MS)
    return () => window.clearInterval(idInterval)
  }, [muat])

  async function jalankanResetPassword() {
    if (!akunDireset) return
    setMereset(true)
    try {
      const { passwordSementara } = await resetPassword(akunDireset.id)
      const caraLogin = akunDireset.role === 'ORANG_TUA' ? `NIK ${akunDireset.nikTersamar}` : `username "${akunDireset.username}"`
      setPasswordBaru({ password: passwordSementara, caraLogin })
      setAkunDireset(null)
      void muat()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mereset password.'))
    } finally {
      setMereset(false)
    }
  }

  function setelahTambah(hasilBuat: { passwordSementara: string; caraLogin: string }) {
    setDialogTambahTerbuka(false)
    toast.success('Akun berhasil dibuat.')
    setPasswordBaru({ password: hasilBuat.passwordSementara, caraLogin: hasilBuat.caraLogin })
    void muat()
  }

  return (
    <>
      <PageHeader
        judul="Kelola Akun"
        subjudul="Akun login untuk admin, guru, dan orang tua."
        aksi={
          <Button className="h-10 rounded-[10px]" onClick={() => setDialogTambahTerbuka(true)}>
            <Plus className="size-4" />
            Buat akun
          </Button>
        }
      />

      <TabelAkun
        tab={<TabGaris item={tabPeran(hasil?.ringkasan)} nilai={role} onUbah={setRole} label="Filter peran" />}
        alat={
          <div className="flex flex-wrap gap-2.5">
            <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={pencarian}
                onChange={(e) => setPencarian(e.target.value)}
                placeholder="Cari nama, email, atau username"
                aria-label="Cari nama, email, atau username"
                className="h-10 rounded-[10px] bg-card pl-9"
              />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filter status" className="h-10! w-36 rounded-[10px] bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SEMUA}>Semua status</SelectItem>
                <SelectItem value="AKTIF">Aktif</SelectItem>
                <SelectItem value="NONAKTIF">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
        hasil={hasil}
        memuat={memuat}
        error={error}
        adaFilter={pencarianAktif !== '' || role !== SEMUA || status !== SEMUA}
        idAkunSaya={user?.id}
        onEdit={setAkunDiubah}
        onResetPassword={setAkunDireset}
        onGantiHalaman={setHalaman}
        onCobaLagi={() => void muat()}
      />

      <DialogTambahAkun terbuka={dialogTambahTerbuka} onTutup={() => setDialogTambahTerbuka(false)} onTersimpan={setelahTambah} />
      <DialogUbahAkun akun={akunDiubah} idAkunSaya={user?.id} onTutup={() => setAkunDiubah(null)} onBerubah={() => void muat()} />

      <DialogKonfirmasi
        terbuka={akunDireset !== null}
        judul="Reset password?"
        pesan={
          <>
            Password akun <strong>{akunDireset?.nama}</strong> akan diganti dengan password sementara yang baru. Password
            lama tidak berlaku lagi, dan pengguna wajib menggantinya saat login berikutnya.
          </>
        }
        labelAksi="Reset Password"
        berbahaya
        memproses={mereset}
        onKonfirmasi={() => void jalankanResetPassword()}
        onBatal={() => setAkunDireset(null)}
      />
      <DialogPasswordSementara
        password={passwordBaru?.password ?? null}
        caraLogin={passwordBaru?.caraLogin ?? ''}
        onTutup={() => setPasswordBaru(null)}
      />
    </>
  )
}
