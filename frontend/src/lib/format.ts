// Semua format tanggal/jam memakai zona Asia/Jakarta dan gaya Indonesia.
const ZONA = 'Asia/Jakarta'

/** "Senin, 16 November 2026" */
export function formatTanggalPanjang(tanggal: Date | string = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: ZONA,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(tanggal))
}

/** "16 Nov 2026" */
export function formatTanggalPendek(tanggal: Date | string): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: ZONA, day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(tanggal))
    .replace('.', '')
}

/** "07:15" */
export function formatJam(tanggal: Date | string): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(tanggal))
    .replace('.', ':')
}

function kunciHari(tanggal: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(tanggal)
}

/** "Hari ini, 07:15 WIB", "Kemarin, 19:22 WIB", atau "12 Okt 2026, 14:05 WIB" */
export function formatWaktuRelatif(tanggal: Date | string, sekarang: Date = new Date()): string {
  const t = new Date(tanggal)
  const jam = `${formatJam(t)} WIB`
  const kemarin = new Date(sekarang.getTime() - 86_400_000)
  if (kunciHari(t) === kunciHari(sekarang)) return `Hari ini, ${jam}`
  if (kunciHari(t) === kunciHari(kemarin)) return `Kemarin, ${jam}`
  return `${formatTanggalPendek(t)}, ${jam}`
}

/** 97.5 → "97,5%" (satu desimal, koma Indonesia). */
export function formatPersen(nilai: number): string {
  return `${nilai.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

/** Jam saja untuk hari ini ("08:14 WIB"), selain itu waktu relatif ("Kemarin, 07:45 WIB"). */
export function formatJamAtauRelatif(tanggal: Date | string, sekarang: Date = new Date()): string {
  const t = new Date(tanggal)
  return kunciHari(t) === kunciHari(sekarang) ? `${formatJam(t)} WIB` : formatWaktuRelatif(t, sekarang)
}

/**
 * Nomor HP Indonesia (10–13 digit) dikelompokkan 4-4-sisanya:
 * "081288349910" → "0812-8834-9910", "0832525454464" → "0832-5254-54464".
 */
export function formatNoHp(noHp: string | null): string {
  if (!noHp) return '-'
  const angka = noHp.replace(/\D/g, '')
  if (angka.length <= 8) return angka
  return `${angka.slice(0, 4)}-${angka.slice(4, 8)}-${angka.slice(8)}`
}

export const LABEL_JENIS_KELAMIN = { LAKI_LAKI: 'Laki-laki', PEREMPUAN: 'Perempuan' } as const
export const LABEL_HUBUNGAN = { AYAH: 'Ayah', IBU: 'Ibu', WALI: 'Wali' } as const

const SAPAAN = /^(ust|ustz|ustadz|ibu|bapak|bpk|dr|dra|hj|h)\.?$/i

/** Inisial maks. 2 huruf dari nama (gelar setelah koma dan sapaan diabaikan). */
export function inisial(nama: string): string {
  const kata = (nama.split(',')[0] ?? '')
    .trim()
    .split(/\s+/)
    .filter((k) => k && !SAPAAN.test(k))
  return ((kata[0]?.[0] ?? '') + (kata[1]?.[0] ?? '')).toUpperCase() || '?'
}

export const LABEL_HARI = { SENIN: 'Senin', SELASA: 'Selasa', RABU: 'Rabu', KAMIS: 'Kamis', JUMAT: "Jum'at", SABTU: 'Sabtu' } as const

/** "07:15", "07:55" → "07:15 – 07:55 WIB" */
export function formatRentangJam(mulai: string, selesai: string): string {
  return `${mulai} – ${selesai} WIB`
}
