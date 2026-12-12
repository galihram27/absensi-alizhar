import { useEffect, useState } from 'react'
import { CircleAlert, Link2, Loader2, Trash2, Unlink, Users } from 'lucide-react'
import { toast } from 'sonner'
import { BagianForm, DialogKerangka } from '@/components/bersama/DialogKerangka'
import { DialogKonfirmasi } from '@/components/bersama/DialogKonfirmasi'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { inisial, LABEL_HUBUNGAN } from '@/lib/format'
import type { HasilCariMurid } from '@/services/dataSekolahService'
import { hapus, hubungkanMurid, lepasMurid, ubah, type Hubungan, type OrangTua } from '@/services/orangTuaService'
import { IsianDataOrangTua, PilihHubungan, type DataDiriOrangTua } from './IsianDataOrangTua'
import { ChipHubungan, KartuAnak } from './KartuAnak'
import { PilihMurid } from './PilihMurid'

type Props = {
  /** null = dialog tertutup */
  orangTua: OrangTua | null
  onTutup: () => void
  /** Data berubah (simpan, hubungkan/lepas anak, hapus) → daftar perlu dimuat ulang. */
  onBerubah: () => void
}

function dataDiriAwal(ortu: OrangTua): DataDiriOrangTua {
  return { nik: '', nama: ortu.nama, email: ortu.email ?? '', noHp: ortu.noHp ?? '' }
}

// TODO(desain): modal Edit orang tua belum ada di mockup (Pertanyaan Terbuka #8).
export function DialogUbahOrangTua({ orangTua, onTutup, onBerubah }: Props) {
  const [data, setData] = useState<OrangTua | null>(null)
  const [dataDiri, setDataDiri] = useState<DataDiriOrangTua>({ nik: '', nama: '', email: '', noHp: '' })
  const [error, setError] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  // Siswa yang dipilih dari pencarian, menunggu tombol "Hubungkan".
  const [calonAnak, setCalonAnak] = useState<HasilCariMurid | null>(null)
  const [hubunganCalon, setHubunganCalon] = useState<Hubungan>('IBU')
  const [menghubungkan, setMenghubungkan] = useState(false)

  const [anakAkanDilepas, setAnakAkanDilepas] = useState<{ id: number; nama: string } | null>(null)
  const [melepas, setMelepas] = useState(false)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false)
  const [menghapus, setMenghapus] = useState(false)

  // Isi ulang form setiap kali dialog dibuka untuk orang tua yang berbeda.
  useEffect(() => {
    if (!orangTua) return
    setData(orangTua)
    setDataDiri(dataDiriAwal(orangTua))
    setCalonAnak(null)
    setError('')
  }, [orangTua])

  function tutup() {
    if (menyimpan) return
    onTutup()
  }

  /** Jalankan satu perubahan ke server; bila berhasil, perbarui data di dialog & daftar di halaman. */
  async function jalankan(aksi: () => Promise<OrangTua>, pesanSukses: string): Promise<boolean> {
    setError('')
    try {
      setData(await aksi())
      toast.success(pesanSukses)
      onBerubah()
      return true
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan perubahan.'))
      return false
    }
  }

  async function simpanDataDiri() {
    if (!data) return
    if (!dataDiri.nama.trim()) return setError('Nama lengkap wajib diisi.')
    if (dataDiri.nik && !/^\d{16}$/.test(dataDiri.nik)) return setError('NIK harus 16 digit angka.')

    setMenyimpan(true)
    const nikBaru = dataDiri.nik || undefined // kosong = NIK tidak diubah
    const berhasil = await jalankan(() => ubah(data.id, { ...dataDiri, nik: nikBaru }), 'Data orang tua berhasil disimpan.')
    if (berhasil) setDataDiri((d) => ({ ...d, nik: '' }))
    setMenyimpan(false)
  }

  async function hubungkanCalon() {
    if (!data || !calonAnak) return
    setMenghubungkan(true)
    const berhasil = await jalankan(() => hubungkanMurid(data.id, calonAnak.id, hubunganCalon), `${calonAnak.nama} berhasil dihubungkan.`)
    if (berhasil) setCalonAnak(null)
    setMenghubungkan(false)
  }

  async function lepasAnak() {
    if (!data || !anakAkanDilepas) return
    setMelepas(true)
    await jalankan(() => lepasMurid(data.id, anakAkanDilepas.id), `${anakAkanDilepas.nama} dilepas.`)
    setMelepas(false)
    setAnakAkanDilepas(null)
  }

  async function hapusOrangTua() {
    if (!data) return
    setMenghapus(true)
    try {
      await hapus(data.id)
      toast.success('Data orang tua berhasil dihapus.')
      setKonfirmasiHapus(false)
      onBerubah()
      onTutup()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus data orang tua.'))
    } finally {
      setMenghapus(false)
    }
  }

  return (
    <>
      <DialogKerangka
        terbuka={orangTua !== null}
        onTutup={tutup}
        judul="Ubah Data Orang Tua"
        deskripsi={data?.nama ?? ''}
        ikon={
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {inisial(data?.nama ?? '')}
          </span>
        }
        infoKepala={data && <InfoAkun ortu={data} />}
        footer={
          <>
            <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setKonfirmasiHapus(true)}>
              <Trash2 className="size-4" />
              Hapus Data
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={tutup} disabled={menyimpan}>
                Tutup
              </Button>
              <Button onClick={() => void simpanDataDiri()} disabled={menyimpan}>
                {menyimpan && <Loader2 className="size-4 animate-spin" />}
                Simpan Data Diri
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

        {data && (
          <>
            <BagianForm nomor={1} judul="Data Diri" deskripsi="Simpan dengan tombol “Simpan Data Diri” di bawah.">
              <IsianDataOrangTua nilai={dataDiri} onUbah={setDataDiri} nikTersamar={data.nik} />
            </BagianForm>

            <BagianForm nomor={2} judul="Anak yang Terhubung" deskripsi="Perubahan di bagian ini langsung tersimpan.">
              <div className="space-y-3">
                {data.anak.length === 0 && (
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                    <Users className="size-6" />
                    Belum ada anak yang terhubung.
                  </div>
                )}

                {data.anak.map((anak) => (
                  <KartuAnak
                    key={anak.id}
                    anak={anak}
                    hubungan={<ChipHubungan label={anak.hubungan ? LABEL_HUBUNGAN[anak.hubungan] : '-'} />}
                    aksi={
                      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setAnakAkanDilepas({ id: anak.id, nama: anak.nama })}>
                        <Unlink className="size-3.5" />
                        Lepas
                      </Button>
                    }
                  />
                ))}

                {calonAnak ? (
                  <KartuAnak
                    anak={calonAnak}
                    belumDisimpan
                    hubungan={<PilihHubungan nilai={hubunganCalon} onUbah={setHubunganCalon} label={`Hubungan dengan ${calonAnak.nama}`} />}
                    aksi={
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => setCalonAnak(null)} disabled={menghubungkan}>
                          Batal
                        </Button>
                        <Button size="sm" onClick={() => void hubungkanCalon()} disabled={menghubungkan}>
                          {menghubungkan ? <Loader2 className="size-3.5 animate-spin" /> : <Link2 className="size-3.5" />}
                          Hubungkan
                        </Button>
                      </div>
                    }
                  />
                ) : (
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">Tambah anak</p>
                    <PilihMurid kecualiId={data.anak.map((a) => a.id)} onPilih={setCalonAnak} />
                  </div>
                )}
              </div>
            </BagianForm>
          </>
        )}
      </DialogKerangka>

      <DialogKonfirmasi
        terbuka={anakAkanDilepas !== null}
        judul="Lepas hubungan anak?"
        pesan={
          <>
            Hubungan <strong>{data?.nama}</strong> dengan <strong>{anakAkanDilepas?.nama}</strong> akan dilepas. Orang tua ini
            tidak bisa lagi melihat presensi dan data anak tersebut. Data siswa dan riwayat presensinya tetap tersimpan.
          </>
        }
        labelAksi="Lepas"
        berbahaya
        memproses={melepas}
        onKonfirmasi={() => void lepasAnak()}
        onBatal={() => setAnakAkanDilepas(null)}
      />

      <DialogKonfirmasi
        terbuka={konfirmasiHapus}
        judul="Hapus data orang tua?"
        pesan={
          <>
            Data <strong>{data?.nama}</strong> beserta hubungan anak dan pengajuan izinnya akan dihapus.
            {data?.akun && ' Akun login orang tua ini juga ikut dihapus.'} Tindakan ini tidak dapat dibatalkan.
          </>
        }
        labelAksi="Hapus"
        berbahaya
        memproses={menghapus}
        onKonfirmasi={() => void hapusOrangTua()}
        onBatal={() => setKonfirmasiHapus(false)}
      />
    </>
  )
}

/** Baris kecil di kepala dialog: NIK tersamar + status akun login. */
function InfoAkun({ ortu }: { ortu: OrangTua }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="rounded-md bg-muted px-2 py-1 tabular-nums">NIK {ortu.nik}</span>
      <span className="text-muted-foreground">Akun login:</span>
      {ortu.akun ? (
        <StatusBadge aktif={ortu.akun.status === 'AKTIF'} />
      ) : (
        <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-muted-foreground">Belum ada</span>
      )}
    </div>
  )
}
