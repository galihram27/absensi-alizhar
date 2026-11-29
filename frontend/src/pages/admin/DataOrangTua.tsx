import { useCallback, useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { DialogPasswordSementara } from '@/components/bersama/DialogPasswordSementara'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getErrorMessage } from '@/lib/api'
import { formatTanggalPanjang } from '@/lib/format'
import { daftarKelas, type Kelas } from '@/services/dataSekolahService'
import { daftar, type DaftarOrangTua, type OrangTua } from '@/services/orangTuaService'
import { DialogTambahOrangTua } from './data-orang-tua/DialogTambahOrangTua'
import { DialogUbahOrangTua } from './data-orang-tua/DialogUbahOrangTua'
import { KartuRingkasan } from './data-orang-tua/KartuRingkasan'
import { TabelOrangTua } from './data-orang-tua/TabelOrangTua'

const DATA_PER_HALAMAN = 10
const JEDA_PENCARIAN_MS = 300
const SEMUA_KELAS = 'semua'

export default function DataOrangTua() {
  const [pencarian, setPencarian] = useState('')
  const [pencarianAktif, setPencarianAktif] = useState('')
  const [idKelas, setIdKelas] = useState(SEMUA_KELAS)
  const [halaman, setHalaman] = useState(1)
  const [semuaKelas, setSemuaKelas] = useState<Kelas[]>([])
  const [hasil, setHasil] = useState<DaftarOrangTua | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState('')
  const [dialogTambahTerbuka, setDialogTambahTerbuka] = useState(false)
  const [orangTuaDiubah, setOrangTuaDiubah] = useState<OrangTua | null>(null)
  const [passwordBaru, setPasswordBaru] = useState<string | null>(null)

  useEffect(() => {
    daftarKelas()
      .then(setSemuaKelas)
      .catch(() => setSemuaKelas([]))
  }, [])

  // Tunda pencarian sebentar supaya tidak memanggil API di setiap ketikan.
  useEffect(() => {
    const id = window.setTimeout(() => setPencarianAktif(pencarian.trim()), JEDA_PENCARIAN_MS)
    return () => window.clearTimeout(id)
  }, [pencarian])

  // Ganti filter → kembali ke halaman 1.
  useEffect(() => {
    setHalaman(1)
  }, [pencarianAktif, idKelas])

  const muat = useCallback(async () => {
    setMemuat(true)
    setError('')
    try {
      const filterKelas = idKelas === SEMUA_KELAS ? undefined : Number(idKelas)
      setHasil(await daftar({ search: pencarianAktif, idKelas: filterKelas, page: halaman, limit: DATA_PER_HALAMAN }))
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data orang tua.'))
    } finally {
      setMemuat(false)
    }
  }, [pencarianAktif, idKelas, halaman])

  useEffect(() => {
    void muat()
  }, [muat])

  function setelahTambah(passwordSementara: string | null) {
    setDialogTambahTerbuka(false)
    toast.success('Data orang tua berhasil ditambahkan.')
    if (passwordSementara) setPasswordBaru(passwordSementara)
    void muat()
  }

  return (
    <>
      <PageHeader
        eyebrow="Direktori Kontak"
        konteks={formatTanggalPanjang()}
        judul="Data Orang Tua & Wali Murid"
        subjudul="Direktori kontak orang tua yang terhubung dengan akun peserta didik"
        aksi={
          <Button className="h-11 rounded-xl" onClick={() => setDialogTambahTerbuka(true)}>
            <Plus className="size-4" />
            Tambah Data Orang Tua
          </Button>
        }
      />

      <KartuRingkasan ringkasan={hasil?.ringkasan ?? null} />

      <section className="mb-6 flex flex-wrap gap-3 rounded-xl bg-card p-4 shadow-sm">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={pencarian}
            onChange={(e) => setPencarian(e.target.value)}
            placeholder="Cari nama orang tua, no. HP, atau nama siswa..."
            aria-label="Cari nama orang tua, no. HP, atau nama siswa"
            className="h-11 rounded-xl border-0 bg-muted pl-11"
          />
        </div>
        <Select value={idKelas} onValueChange={setIdKelas}>
          <SelectTrigger aria-label="Filter kelas" className="h-11 w-44 rounded-xl border-0 bg-muted px-4 font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEMUA_KELAS}>Semua Kelas</SelectItem>
            {semuaKelas.map((k) => (
              <SelectItem key={k.id} value={String(k.id)}>
                Kelas {k.namaKelas}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <TabelOrangTua
        hasil={hasil}
        memuat={memuat}
        error={error}
        adaFilter={pencarianAktif !== '' || idKelas !== SEMUA_KELAS}
        onEdit={setOrangTuaDiubah}
        onGantiHalaman={setHalaman}
        onCobaLagi={() => void muat()}
      />

      <DialogTambahOrangTua terbuka={dialogTambahTerbuka} onTutup={() => setDialogTambahTerbuka(false)} onTersimpan={setelahTambah} />
      <DialogUbahOrangTua orangTua={orangTuaDiubah} onTutup={() => setOrangTuaDiubah(null)} onBerubah={() => void muat()} />
      <DialogPasswordSementara password={passwordBaru} caraLogin="NIK orang tua yang baru didaftarkan" onTutup={() => setPasswordBaru(null)} />
    </>
  )
}
