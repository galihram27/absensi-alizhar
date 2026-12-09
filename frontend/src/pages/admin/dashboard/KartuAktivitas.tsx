import { Link } from 'react-router'
import {
  ClipboardCheck,
  Clock,
  FileCheck,
  FileText,
  KeyRound,
  Link2,
  RefreshCw,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { JudulKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatJamAtauRelatif } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DashboardAdmin, JenisAktivitas } from '@/services/dashboardAdminService'

type Aktivitas = DashboardAdmin['aktivitasTerbaru'][number]

// Judul, ikon, dan warna ikon untuk tiap jenis log aktivitas.
const TAMPILAN_AKTIVITAS: Record<JenisAktivitas, { judul: string; ikon: LucideIcon; warna: string }> = {
  SINKRONISASI: { judul: 'Sinkronisasi Data Sekolah', ikon: RefreshCw, warna: 'bg-badge-aktif text-badge-aktif-foreground' },
  BUAT_AKUN: { judul: 'Pembuatan Akun Baru', ikon: UserPlus, warna: 'bg-badge-orang-tua text-badge-orang-tua-foreground' },
  UBAH_AKUN: { judul: 'Perubahan Akun', ikon: UserCog, warna: 'bg-badge-guru text-badge-guru-foreground' },
  RESET_PASSWORD: { judul: 'Reset Kata Sandi', ikon: KeyRound, warna: 'bg-badge-peringatan text-badge-peringatan-foreground' },
  HAPUS_AKUN: { judul: 'Penghapusan Akun', ikon: UserMinus, warna: 'bg-badge-bahaya text-badge-bahaya-foreground' },
  PEMETAAN_ORANG_TUA: { judul: 'Pemetaan Orang Tua', ikon: Link2, warna: 'bg-badge-admin text-badge-admin-foreground' },
  KELOLA_ORANG_TUA: { judul: 'Pembaruan Data Orang Tua', ikon: Users, warna: 'bg-badge-admin text-badge-admin-foreground' },
  SUBMIT_ABSENSI: { judul: 'Presensi Pelajaran Disimpan', ikon: ClipboardCheck, warna: 'bg-badge-aktif text-badge-aktif-foreground' },
  CATAT_KETERLAMBATAN: { judul: 'Pencatatan Keterlambatan', ikon: Clock, warna: 'bg-badge-bahaya text-badge-bahaya-foreground' },
  AJUKAN_IZIN: { judul: 'Pengajuan Izin Baru', ikon: FileText, warna: 'bg-badge-peringatan text-badge-peringatan-foreground' },
  VERIFIKASI_IZIN: { judul: 'Verifikasi Izin', ikon: FileCheck, warna: 'bg-badge-guru text-badge-guru-foreground' },
  LOGIN: { judul: 'Login', ikon: UserCog, warna: 'bg-badge-nonaktif text-badge-nonaktif-foreground' },
}

/** Kartu "Aktivitas Sistem Terbaru". `daftar` null = masih memuat. */
export function KartuAktivitas({ daftar }: { daftar: Aktivitas[] | null }) {
  return (
    <Kartu>
      <JudulKartu
        judul="Aktivitas Sistem Terbaru"
        subjudul="Log operasional dan sinkronisasi data sekolah"
        kanan={
          <Link to="/admin/laporan?tipe=aktivitas" className="text-sm font-semibold text-primary hover:underline">
            Lihat Semua
          </Link>
        }
      />
      <IsiAktivitas daftar={daftar} />
    </Kartu>
  )
}

function IsiAktivitas({ daftar }: { daftar: Aktivitas[] | null }) {
  if (daftar === null) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    )
  }

  if (daftar.length === 0) {
    return <p className="rounded-xl bg-muted px-4 py-8 text-center text-sm text-muted-foreground">Belum ada aktivitas tercatat.</p>
  }

  return (
    <ul className="space-y-3">
      {daftar.map((aktivitas) => (
        <BarisAktivitas key={aktivitas.id} aktivitas={aktivitas} />
      ))}
    </ul>
  )
}

function BarisAktivitas({ aktivitas }: { aktivitas: Aktivitas }) {
  const tampilan = TAMPILAN_AKTIVITAS[aktivitas.jenis]
  const Ikon = tampilan.ikon

  return (
    <li className="flex items-center gap-3 rounded-xl bg-muted px-3 py-3 sm:gap-4 sm:px-4">
      <span className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-lg', tampilan.warna)}>
        <Ikon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{tampilan.judul}</p>
        <p className="truncate text-xs text-muted-foreground">
          Oleh {aktivitas.pelaku ?? 'Sistem'} • {aktivitas.deskripsi}
        </p>
        {/* Di HP jam pindah ke bawah teks agar judul aktivitas tidak terpotong habis. */}
        <time dateTime={aktivitas.waktu} className="mt-0.5 block text-xs text-muted-foreground sm:hidden">
          {formatJamAtauRelatif(aktivitas.waktu)}
        </time>
      </div>
      <time dateTime={aktivitas.waktu} className="hidden shrink-0 text-xs text-muted-foreground sm:block">
        {formatJamAtauRelatif(aktivitas.waktu)}
      </time>
    </li>
  )
}
