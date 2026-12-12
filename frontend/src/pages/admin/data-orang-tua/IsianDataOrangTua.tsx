import { useId, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Hubungan } from '@/services/orangTuaService'

export type DataDiriOrangTua = { nik: string; nama: string; email: string; noHp: string }

type Props = {
  nilai: DataDiriOrangTua
  onUbah: (nilai: DataDiriOrangTua) => void
  /** Saat mengubah data: NIK lama ditampilkan tersamar sebagai petunjuk, boleh dikosongkan. */
  nikTersamar?: string
}

/** Isian NIK, nama, no. HP, dan email — dipakai dialog Tambah & Ubah. */
export function IsianDataOrangTua({ nilai, onUbah, nikTersamar }: Props) {
  const id = useId()
  const ubah = (kolom: keyof DataDiriOrangTua) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onUbah({ ...nilai, [kolom]: e.target.value })

  const keteranganNik = nikTersamar
    ? `NIK saat ini ${nikTersamar}. Kosongkan bila tidak diubah.`
    : 'Sesuai KTP. NIK dipakai orang tua untuk login.'

  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      <Kolom id={`${id}-nama`} label="Nama lengkap" wajib className="sm:col-span-2">
        <Input id={`${id}-nama`} value={nilai.nama} onChange={ubah('nama')} placeholder="Nama sesuai KTP" className="h-11 rounded-lg" />
      </Kolom>

      <Kolom id={`${id}-nik`} label="NIK" wajib={!nikTersamar} keterangan={keteranganNik} className="sm:col-span-2">
        <Input
          id={`${id}-nik`}
          value={nilai.nik}
          onChange={ubah('nik')}
          inputMode="numeric"
          maxLength={16}
          placeholder={nikTersamar ? 'Isi NIK baru bila ingin mengganti' : '16 digit angka'}
          className="h-11 rounded-lg tabular-nums tracking-wide"
          autoComplete="off"
        />
      </Kolom>

      <Kolom id={`${id}-hp`} label="No. WhatsApp / HP" keterangan="Dipakai untuk tombol Hubungi.">
        <Input id={`${id}-hp`} value={nilai.noHp} onChange={ubah('noHp')} inputMode="tel" placeholder="0812xxxxxxxx" className="h-11 rounded-lg" />
      </Kolom>

      <Kolom id={`${id}-email`} label="Email" keterangan="Opsional.">
        <Input id={`${id}-email`} type="email" value={nilai.email} onChange={ubah('email')} placeholder="nama@email.com" className="h-11 rounded-lg" />
      </Kolom>
    </div>
  )
}

function Kolom(props: { id: string; label: string; wajib?: boolean; keterangan?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`space-y-1.5 ${props.className ?? ''}`}>
      <Label htmlFor={props.id}>
        {props.label} {props.wajib && <span className="text-destructive">*</span>}
      </Label>
      {props.children}
      {props.keterangan && <p className="text-xs text-muted-foreground">{props.keterangan}</p>}
    </div>
  )
}

/** Pilihan hubungan dengan anak (Ayah/Ibu/Wali). */
export function PilihHubungan({ nilai, onUbah, label }: { nilai: Hubungan; onUbah: (h: Hubungan) => void; label: string }) {
  return (
    <Select value={nilai} onValueChange={(v) => onUbah(v as Hubungan)}>
      <SelectTrigger aria-label={label} className="h-9 w-32 rounded-lg">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="AYAH">Ayah</SelectItem>
        <SelectItem value="IBU">Ibu</SelectItem>
        <SelectItem value="WALI">Wali</SelectItem>
      </SelectContent>
    </Select>
  )
}
