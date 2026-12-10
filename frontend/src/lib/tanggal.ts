const ZONA = 'Asia/Jakarta'

/** Tanggal hari ini (Asia/Jakarta) dalam format "YYYY-MM-DD", untuk input type="date" & query API. */
export function tanggalHariIni(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date())
}

/** Tanggal 1 bulan berjalan, "YYYY-MM-01". */
export function awalBulanIni(): string {
  return `${tanggalHariIni().slice(0, 8)}01`
}

/** "2026-11-16" → "16 Nov 2026" (tanpa geser zona waktu). */
export function formatTanggalSingkat(tanggal: string): string {
  const [tahun, bulan, hari] = tanggal.split('-')
  const namaBulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][Number(bulan) - 1]
  return `${hari} ${namaBulan} ${tahun}`
}

/** "2026-11" → "November 2026" (gaya long) / "Nov 2026" (gaya short). */
export function namaBulan(bulan: string, gaya: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat('id-ID', { month: gaya, year: 'numeric', timeZone: 'UTC' }).format(new Date(`${bulan}-01T00:00:00Z`))
}

/** Bulan berjalan dan (jumlah − 1) bulan sebelumnya dalam format "YYYY-MM", terbaru dulu. */
export function daftarBulanTerakhir(jumlah: number): string[] {
  const [tahun, bulan] = tanggalHariIni().split('-').map(Number)
  return Array.from({ length: jumlah }, (_, i) => new Date(Date.UTC(tahun!, bulan! - 1 - i, 1)).toISOString().slice(0, 7))
}

/** "2026-11-16" → "Senin, 16 Nov 2026" (tanpa geser zona waktu). */
export function formatTanggalBerhari(tanggal: string): string {
  const hari = new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${tanggal}T00:00:00Z`))
  return `${hari}, ${formatTanggalSingkat(tanggal)}`
}

/** "2026-11-16" + n hari → "YYYY-MM-DD" (n boleh negatif). */
export function tambahHari(tanggal: string, jumlah: number): string {
  const waktu = new Date(`${tanggal}T00:00:00Z`)
  waktu.setUTCDate(waktu.getUTCDate() + jumlah)
  return waktu.toISOString().slice(0, 10)
}

/** Jumlah hari kalender dari mulai s.d. selesai (keduanya ikut dihitung). */
export function jumlahHariInklusif(mulai: string, selesai: string): number {
  return (Date.parse(`${selesai}T00:00:00Z`) - Date.parse(`${mulai}T00:00:00Z`)) / 86_400_000 + 1
}

/** "2026-12-09" → "Rabu, 9 Des" (tanpa tahun, untuk tabel harian). */
export function formatHariTanggalPendek(tanggal: string): string {
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${tanggal}T00:00:00Z`))
    .replace('.', '')
}
