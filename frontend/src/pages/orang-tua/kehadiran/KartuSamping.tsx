import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import type { KehadiranAnak } from '@/services/portalOrangTuaService'

// Tiga kartu kolom kanan halaman Kehadiran & Presensi.

function JudulKecil({ judul, chip, warnaChip }: { judul: string; chip: string; warnaChip?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold tracking-wide uppercase">{judul}</h2>
      <span className={cn('rounded-md bg-muted px-2 py-0.5 text-xs font-medium', warnaChip)}>{chip}</span>
    </div>
  )
}

export function KartuLogGerbang({ data }: { data: KehadiranAnak }) {
  const { gerbang } = data
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm">
      <JudulKecil judul="Log Gerbang & Keterlambatan" chip="Piket" />
      {gerbang ? (
        <div className="rounded-xl border border-status-terlambat/40 bg-status-terlambat/5 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">Timestamp Tiba</span>
            <span className="text-lg font-bold text-status-terlambat-foreground tabular-nums">{gerbang.jamTiba} WIB</span>
          </div>
          <p className="mt-2 text-status-terlambat-foreground">
            Dicatat Guru Piket ({gerbang.guruPiket}) di gerbang sekolah. Pembinaan membaca buku di perpustakaan ({data.durasiPembinaanMenit} menit){' '}
            {gerbang.statusPembinaan === 'SEDANG' ? 'sedang berlangsung.' : 'sudah selesai.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-status-hadir/30 bg-badge-aktif/40 p-4 text-sm">
          <p className="font-semibold">Tidak ada catatan keterlambatan</p>
          <p className="mt-1 text-xs text-muted-foreground">Guru piket tidak mencatat ananda tiba setelah batas masuk {data.batasMasuk} WIB pada tanggal ini.</p>
        </div>
      )}
    </section>
  )
}

function kesimpulanDuaJalur(data: KehadiranAnak): string {
  if (data.jumlahTercatat === 0) return 'Menunggu guru mata pelajaran menyimpan presensi.'
  if (!data.duaJalurSinkron) return 'Ada jam pelajaran berstatus Tidak Hadir padahal ananda tercatat berada di sekolah. Silakan hubungi wali kelas.'
  if (data.gerbang) return 'Tidak ada penanda bolos/tidak masuk kelas. Presensi ananda terverifikasi setelah pembinaan.'
  return 'Tidak ada penanda bolos/tidak masuk kelas. Data guru ampu dan guru piket sesuai.'
}

export function KartuVerifikasiDuaJalur({ data }: { data: KehadiranAnak }) {
  const sinkron = data.duaJalurSinkron
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm">
      <JudulKecil
        judul="Verifikasi Dua Jalur Absensi"
        chip={sinkron ? 'Sinkron' : 'Perlu Dicek'}
        warnaChip={sinkron ? 'bg-badge-aktif text-badge-aktif-foreground' : 'bg-badge-bahaya text-badge-bahaya-foreground'}
      />
      <div className="space-y-2 rounded-xl border bg-muted/40 p-3 text-xs">
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">Jalur Guru Ampu:</span>
          <span className="text-right font-semibold">{data.jumlahTercatat === 0 ? 'Belum ada presensi' : data.ringkasanJam}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">Jalur Guru Piket:</span>
          {data.gerbang ? (
            <span className="font-semibold text-status-terlambat-foreground">Tiba {data.gerbang.jamTiba} WIB</span>
          ) : (
            <span className="font-semibold">Tidak tercatat terlambat</span>
          )}
        </div>
        <p className="border-t pt-2 text-muted-foreground">{kesimpulanDuaJalur(data)}</p>
      </div>
    </section>
  )
}

export function KartuTindakLanjutCepat() {
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm">
      <h2 className="text-sm font-semibold tracking-wide uppercase">Tindak Lanjut Cepat</h2>
      <p className="mt-1 text-xs text-muted-foreground">Perlu menyampaikan keterangan sakit/izin atau meninjau rekap kehadiran bulanan ananda?</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link to="/orang-tua/izin" className="inline-flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          Pengajuan Izin
        </Link>
        <Link to="/orang-tua/riwayat" className="inline-flex h-10 items-center justify-center rounded-lg border bg-card text-sm font-semibold hover:bg-muted">
          Riwayat Presensi
        </Link>
      </div>
    </section>
  )
}
