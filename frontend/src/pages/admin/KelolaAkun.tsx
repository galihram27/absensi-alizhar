import { useCallback, useEffect, useState } from 'react'
import { CircleCheck, CircleDashed, CircleSlash, GraduationCap, Plus, Search, ShieldCheck, Users, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { DialogKonfirmasi } from '@/components/bersama/DialogKonfirmasi'
import { DialogPasswordSementara } from '@/components/bersama/DialogPasswordSementara'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SelectFilter, type OpsiFilter } from '@/components/bersama/SelectFilter'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { formatJam } from '@/lib/format'
import type { Role } from '@/services/authService'
import { daftar, resetPassword, type Akun, type DaftarAkun, type StatusAkun } from '@/services/akunService'
import { DialogTambahAkun } from './kelola-akun/DialogTambahAkun'
import { DialogUbahAkun } from './kelola-akun/DialogUbahAkun'
import { KartuRingkasanAkun } from './kelola-akun/KartuRingkasanAkun'
import { TabelAkun } from './kelola-akun/TabelAkun'

const AKUN_PER_HALAMAN = 10
const JEDA_PENCARIAN_MS = 300
// Mockup: "Diperbarui otomatis • Real-time" → dimuat ulang tiap 60 detik (tanpa WebSocket).
const INTERVAL_MUAT_ULANG_MS = 60_000
const SEMUA = 'semua'

type PasswordUntukDitampilkan = { password: string; caraLogin: string }

/** Pilihan filter role, lengkap dengan jumlah akun dari kartu ringkasan. */
function opsiRole(ringkasan: DaftarAkun['ringkasan'] | undefined): OpsiFilter[] {
  return [
    { value: SEMUA, label: 'Semua Role', keterangan: 'Tampilkan seluruh akun', ikon: UsersRound, jumlah: ringkasan?.total },
    {
      value: 'GURU',
      label: 'Guru',
      keterangan: 'Guru ampu & guru piket',
      ikon: GraduationCap,
      warnaIkon: 'bg-badge-guru text-badge-guru-foreground',
      jumlah: ringkasan?.guru,
    },
    {
      value: 'ORANG_TUA',
      label: 'Orang Tua',
      keterangan: 'Login memakai NIK',
      ikon: Users,
      warnaIkon: 'bg-badge-orang-tua text-badge-orang-tua-foreground',
      jumlah: ringkasan?.orangTua,
    },
    {
      value: 'ADMIN',
      label: 'Admin',
      keterangan: 'Tata usaha sekolah',
      ikon: ShieldCheck,
      warnaIkon: 'bg-badge-admin text-badge-admin-foreground',
      jumlah: ringkasan?.admin,
    },
  ]
}

const OPSI_STATUS: OpsiFilter[] = [
  { value: SEMUA, label: 'Semua Status', keterangan: 'Aktif dan nonaktif', ikon: CircleDashed },
  { value: 'AKTIF', label: 'Aktif', keterangan: 'Bisa login', ikon: CircleCheck, warnaIkon: 'bg-badge-aktif text-badge-aktif-foreground' },
  { value: 'NONAKTIF', label: 'Nonaktif', keterangan: 'Tidak bisa login', ikon: CircleSlash, warnaIkon: 'bg-badge-nonaktif text-badge-nonaktif-foreground' },
]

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
  const [diperbaruiPukul, setDiperbaruiPukul] = useState('')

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
      setDiperbaruiPukul(formatJam(new Date()))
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
        eyebrow="Manajemen Akses"
        eyebrowChip
        konteks="SMP Islam Al-Izhar Pondok Labu"
        judul="Kelola Akun Pengguna"
        subjudul="Atur hak akses dan status akun Guru, Orang Tua, dan Admin"
        tampilkanTanggal
        aksi={
          <Button className="h-11 rounded-xl" onClick={() => setDialogTambahTerbuka(true)}>
            <Plus className="size-4" />
            Tambah Akun Baru
          </Button>
        }
      />

      <KartuRingkasanAkun ringkasan={hasil?.ringkasan ?? null} />

      <section className="mb-6 flex flex-wrap gap-3 rounded-xl bg-card p-4 shadow-sm">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={pencarian}
            onChange={(e) => setPencarian(e.target.value)}
            placeholder="Cari nama, email, atau username..."
            aria-label="Cari nama, email, atau username"
            className="h-11 rounded-xl border-0 bg-muted pl-11"
          />
        </div>
        <SelectFilter value={role} onChange={setRole} judul="Filter role" nilaiSemua={SEMUA} opsi={opsiRole(hasil?.ringkasan)} />
        <SelectFilter value={status} onChange={setStatus} judul="Filter status" nilaiSemua={SEMUA} opsi={OPSI_STATUS} />
      </section>

      <TabelAkun
        hasil={hasil}
        memuat={memuat}
        error={error}
        adaFilter={pencarianAktif !== '' || role !== SEMUA || status !== SEMUA}
        idAkunSaya={user?.id}
        diperbaruiPukul={diperbaruiPukul}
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
