import { api } from './api'

/** Ambil nama file dari header `Content-Disposition: attachment; filename="..."`. */
function namaFileDariHeader(header: string | undefined): string | null {
  const cocok = header?.match(/filename="([^"]+)"/)
  return cocok?.[1] ?? null
}

/**
 * Unduh file dari API (cookie login ikut terkirim) lalu simpan lewat browser.
 * Dipakai untuk Export Excel / Unduh PDF.
 */
export async function unduhFile(url: string, params: object, namaCadangan: string) {
  const respons = await api.get<Blob>(url, { params, responseType: 'blob' })
  const namaFile = namaFileDariHeader(respons.headers['content-disposition'] as string | undefined) ?? namaCadangan

  const alamatSementara = URL.createObjectURL(respons.data)
  const tautan = document.createElement('a')
  tautan.href = alamatSementara
  tautan.download = namaFile
  document.body.appendChild(tautan)
  tautan.click()
  tautan.remove()
  URL.revokeObjectURL(alamatSementara)
}
