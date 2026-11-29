import { useState } from 'react'
import { CircleAlert, Loader2, UserPlus, Users, X } from 'lucide-react'
import { BagianForm, DialogKerangka } from '@/components/bersama/DialogKerangka'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { getErrorMessage } from '@/lib/api'
import type { HasilCariMurid } from '@/services/dataSekolahService'
import { buat, type Hubungan } from '@/services/orangTuaService'
import { IsianDataOrangTua, PilihHubungan, type DataDiriOrangTua } from './IsianDataOrangTua'
import { KartuAnak } from './KartuAnak'
import { PilihMurid } from './PilihMurid'

const DATA_KOSONG: DataDiriOrangTua = { nik: '', nama: '', email: '', noHp: '' }
const HUBUNGAN_AWAL: Hubungan = 'IBU'

type AnakDipilih = HasilCariMurid & { hubungan: Hubungan }

type Props = {
  terbuka: boolean
  onTutup: () => void
  /** Dipanggil setelah tersimpan; passwordSementara terisi bila akun login dibuat. */
  onTersimpan: (passwordSementara: string | null) => void
}

// TODO(desain): form Tambah Data Orang Tua belum ada di mockup (Pertanyaan Terbuka #8).
export function DialogTambahOrangTua({ terbuka, onTutup, onTersimpan }: Props) {
  const [dataDiri, setDataDiri] = useState(DATA_KOSONG)
  const [anak, setAnak] = useState<AnakDipilih[]>([])
  const [buatAkun, setBuatAkun] = useState(false)
  const [error, setError] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  function kosongkan() {
    setDataDiri(DATA_KOSONG)
    setAnak([])
    setBuatAkun(false)
    setError('')
  }

  function tutup() {
    if (menyimpan) return
    kosongkan()
    onTutup()
  }

  function tambahAnak(murid: HasilCariMurid) {
    setAnak((daftar) => [...daftar, { ...murid, hubungan: HUBUNGAN_AWAL }])
  }

  function ubahHubungan(idMurid: number, hubungan: Hubungan) {
    setAnak((daftar) => daftar.map((a) => (a.id === idMurid ? { ...a, hubungan } : a)))
  }

  function hapusAnak(idMurid: number) {
    setAnak((daftar) => daftar.filter((a) => a.id !== idMurid))
  }

  async function simpan() {
    setError('')
    if (!dataDiri.nama.trim()) return setError('Nama lengkap wajib diisi.')
    if (!/^\d{16}$/.test(dataDiri.nik)) return setError('NIK harus 16 digit angka.')
    if (buatAkun && anak.length === 0) return setError('Pilih minimal 1 anak sebelum membuatkan akun login.')

    setMenyimpan(true)
    try {
      const hasil = await buat({
        ...dataDiri,
        anak: anak.map((a) => ({ idMurid: a.id, hubungan: a.hubungan })),
        buatAkun,
      })
      kosongkan()
      onTersimpan(hasil.passwordSementara)
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan data orang tua.'))
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <DialogKerangka
      terbuka={terbuka}
      onTutup={tutup}
      judul="Tambah Data Orang Tua"
      deskripsi="Lengkapi data kontak orang tua/wali, lalu hubungkan dengan anaknya."
      ikon={
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-badge-aktif text-primary">
          <UserPlus className="size-5" />
        </span>
      }
      footer={
        <>
          <p className="text-xs text-muted-foreground">
            <span className="text-destructive">*</span> wajib diisi
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={tutup} disabled={menyimpan}>
              Batal
            </Button>
            <Button onClick={() => void simpan()} disabled={menyimpan}>
              {menyimpan && <Loader2 className="size-4 animate-spin" />}
              Simpan Data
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

      <BagianForm nomor={1} judul="Data Diri" deskripsi="Identitas dan kontak orang tua/wali.">
        <IsianDataOrangTua nilai={dataDiri} onUbah={setDataDiri} />
      </BagianForm>

      <BagianForm nomor={2} judul="Anak yang Terhubung" deskripsi="Cari siswa berdasarkan nama atau NIS, lalu tentukan hubungannya.">
        <div className="space-y-3">
          <PilihMurid kecualiId={anak.map((a) => a.id)} onPilih={tambahAnak} />

          {anak.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              <Users className="size-6" />
              Belum ada anak yang dipilih.
            </div>
          ) : (
            anak.map((a) => (
              <KartuAnak
                key={a.id}
                anak={a}
                belumDisimpan
                hubungan={<PilihHubungan nilai={a.hubungan} onUbah={(h) => ubahHubungan(a.id, h)} label={`Hubungan dengan ${a.nama}`} />}
                aksi={
                  <Button variant="ghost" size="icon-sm" onClick={() => hapusAnak(a.id)} aria-label={`Batalkan pilihan ${a.nama}`}>
                    <X className="size-4" />
                  </Button>
                }
              />
            ))
          )}
        </div>
      </BagianForm>

      <BagianForm nomor={3} judul="Akun Login" deskripsi="Opsional — bisa juga dibuat nanti di Kelola Akun.">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-badge-aktif/40">
          <Checkbox checked={buatAkun} onCheckedChange={(v) => setBuatAkun(v === true)} className="mt-0.5" />
          <span>
            <span className="font-medium">Buatkan akun login sekarang</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Orang tua login memakai NIK. Password sementara ditampilkan sekali setelah disimpan dan wajib diganti saat
              login pertama.
            </span>
          </span>
        </label>
      </BagianForm>
    </DialogKerangka>
  )
}
