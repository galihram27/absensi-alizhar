/**
 * Tautan chat WhatsApp dari nomor HP Indonesia.
 * wa.me memakai format internasional tanpa "+" atau "0" di depan: 0812… → 62812…
 */
export function tautanWhatsApp(noHp: string | null): string | null {
  if (!noHp) return null
  let angka = noHp.replace(/\D/g, '')
  if (angka.startsWith('0')) angka = `62${angka.slice(1)}`
  return `https://wa.me/${angka}`
}
