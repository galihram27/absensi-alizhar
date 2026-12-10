import { KeyRound, Phone, Users } from 'lucide-react'
import { KartuStatistik } from '@/components/bersama/KartuStatistik'
import type { DaftarOrangTua } from '@/services/orangTuaService'

/**
 * Tiga kartu angka di atas tabel orang tua.
 * TODO(desain): desain baru menampilkan "Siswa sudah terhubung 33/330" dan "Belum punya akun";
 * angka itu belum dikirim backend, jadi sementara diganti "Sudah punya akun" (persen) dan "Punya nomor HP".
 */
export function KartuRingkasan({ ringkasan }: { ringkasan: DaftarOrangTua['ringkasan'] | null }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
      <KartuStatistik label="Orang tua terdaftar" nilai={ringkasan ? ringkasan.total.toLocaleString('id-ID') : null} ikon={Users} warna="biru" />
      <KartuStatistik
        label="Sudah punya akun"
        nilai={ringkasan ? `${ringkasan.persenPunyaAkun}%` : null}
        keterangan="bisa login ke portal"
        ikon={KeyRound}
        warna="hijau"
      />
      <KartuStatistik
        label="Punya nomor HP"
        nilai={ringkasan ? ringkasan.punyaWhatsapp.toLocaleString('id-ID') : null}
        keterangan="bisa dihubungi via WhatsApp"
        ikon={Phone}
        warna="kuning"
      />
    </div>
  )
}
