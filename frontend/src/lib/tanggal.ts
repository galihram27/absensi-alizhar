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
