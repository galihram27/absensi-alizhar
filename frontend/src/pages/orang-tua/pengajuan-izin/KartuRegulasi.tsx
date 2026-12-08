import type { Regulasi } from '@/services/izinService'

/** Kartu "Regulasi & Bantuan Piket": aturan singkat + kontak pos piket dari konfigurasi server. */
export function KartuRegulasi({ regulasi }: { regulasi: Regulasi }) {
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm md:p-6">
      <h2 className="text-sm font-bold tracking-wide uppercase">Regulasi &amp; Bantuan Piket</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Izin lebih dari <strong className="text-foreground">{regulasi.maksHariSakitTanpaLampiran} hari</strong> dianjurkan melampirkan surat
        keterangan dokter/resmi (wajib untuk sakit). Pengajuan paling jauh {regulasi.maksHariMundur} hari ke belakang. Izin yang disetujui
        wali kelas otomatis terisi pada presensi pelajaran ananda.
      </p>
      <div className="mt-4 rounded-xl border px-4 py-3">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">Layanan Guru Piket Harian</p>
        {/* TODO(desain): kontak pos piket resmi belum dikonfirmasi sekolah; diisi lewat env KONTAK_POS_PIKET. */}
        <p className="mt-0.5 text-sm font-semibold">
          Pos Piket SMP Al-Izhar{regulasi.kontakPosPiket ? ` • ${regulasi.kontakPosPiket}` : ''}
        </p>
        {!regulasi.kontakPosPiket && <p className="text-xs text-muted-foreground">Hubungi pos piket di lobi sekolah pada jam sekolah.</p>}
      </div>
    </section>
  )
}
