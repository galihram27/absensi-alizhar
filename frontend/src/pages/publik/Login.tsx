import { useEffect, useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CircleAlert, Eye, EyeOff, GraduationCap, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { berandaRole } from '@/services/authService'
import { ringkasanPublik, type RingkasanPublik } from '@/services/umumService'

const TAHUN_INI = new Date().getFullYear()

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const idForm = useId()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [tampilkanPassword, setTampilkanPassword] = useState(false)
  const [ingatPerangkat, setIngatPerangkat] = useState(false)
  const [errorField, setErrorField] = useState<{ identifier?: string; password?: string }>({})
  const [errorServer, setErrorServer] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [bantuanTerbuka, setBantuanTerbuka] = useState(false)
  const [ringkasan, setRingkasan] = useState<RingkasanPublik | null>(null)

  useEffect(() => {
    ringkasanPublik().then(setRingkasan).catch(() => setRingkasan(null))
  }, [])

  async function kirim(e: FormEvent) {
    e.preventDefault()
    const errors: typeof errorField = {}
    if (!identifier.trim()) errors.identifier = 'Username/NIK wajib diisi.'
    if (!password) errors.password = 'Kata sandi wajib diisi.'
    setErrorField(errors)
    setErrorServer('')
    if (errors.identifier || errors.password) return

    setMengirim(true)
    try {
      const profil = await login({ identifier: identifier.trim(), password, ingatPerangkat })
      const beranda = berandaRole(profil.role)
      const dari = (location.state as { dari?: string } | null)?.dari
      const tujuan = profil.harusGantiPassword ? '/ganti-password' : dari?.startsWith(beranda) ? dari : beranda
      navigate(tujuan, { replace: true })
    } catch (err) {
      setErrorServer(getErrorMessage(err, 'Gagal masuk. Coba lagi.'))
    } finally {
      setMengirim(false)
    }
  }

  const labelTa = ringkasan?.tahunAjaran?.label

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[40%_1fr]">
      {/* ── Panel kiri (desktop) ── */}
      <aside className="relative hidden overflow-hidden bg-primary-strong text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <PolaHeksagon />
        <div className="relative space-y-6">
          {labelTa && (
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm">
              <span className="size-2 rounded-full bg-accent-yellow" aria-hidden="true" />
              {labelTa}
            </span>
          )}
          <div className="flex items-center gap-4">
            <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10">
              <GraduationCap className="size-6" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/75 uppercase">Sistem Presensi &amp; Pemantauan</p>
              <h1 className="text-2xl font-bold xl:text-3xl">SMP Islam Al-Izhar Pondok Labu</h1>
            </div>
          </div>
          <p className="max-w-lg leading-relaxed text-white/85">
            Pemantauan kehadiran peserta didik secara real-time per jam pelajaran dan pencatatan kedatangan harian yang
            terhubung langsung antara Guru Piket dan Orang Tua.
          </p>
          <div className="max-w-lg space-y-3">
            <KartuInfo
              judul="Cakupan Jenjang SMP Terpadu"
              isi={`Mendukung pemantauan sekitar ${ringkasan ? `±${ringkasan.jumlahSiswaAktif.toLocaleString('id-ID')}` : ''} peserta didik SMP`}
              chip={ringkasan ? `±${ringkasan.jumlahSiswaAktif.toLocaleString('id-ID')} Siswa` : '…'}
            />
            <KartuInfo
              judul="Pencatatan Digital Terarah"
              isi="Tanpa perangkat biometrik & tanpa akun login siswa"
              chip="Wali & Piket"
              chipKuning
            />
          </div>
        </div>
        {/* TODO(desain): konfirmasi alamat resmi sekolah (Pertanyaan Terbuka #23). */}
        <p className="relative border-t border-white/15 pt-5 text-xs text-white/70">
          Jl. RS. Fatmawati Kav. 47, Pondok Labu, Jakarta Selatan • Portal Login User
        </p>
      </aside>

      {/* ── Kolom kanan ── */}
      <main className="flex min-h-screen flex-col">
        {/* Header hijau (mobile) */}
        <div className="relative overflow-hidden bg-primary-strong px-5 pt-6 pb-14 text-white lg:hidden">
          <PolaHeksagon />
          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] max-[379px]:hidden">
              <span className="size-1.5 rounded-full bg-accent-yellow" aria-hidden="true" />
              SMP • Pondok Labu
            </span>
            {labelTa && (
              <span className="truncate rounded-full bg-badge-peringatan px-2.5 py-1 text-[10px] font-semibold text-badge-peringatan-foreground">
                {labelTa}
              </span>
            )}
          </div>
          <div className="relative mt-5 flex min-w-0 items-center gap-3">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10">
              <GraduationCap className="size-5 text-accent-yellow" />
            </span>
            <div className="min-w-0">
              <p className="text-base leading-snug font-bold">SMP Islam Al-Izhar Pondok Labu</p>
              <p className="text-[11px] text-white/80">Sistem Monitoring Orang Tua &amp; Absensi Real-Time</p>
            </div>
          </div>
        </div>

        <div className="hidden items-center justify-between px-10 pt-8 text-sm lg:flex">
          <span className="text-muted-foreground">Akses Portal Terverifikasi</span>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-primary">
            SMP Islam Al-Izhar
          </span>
        </div>

        <div className="flex flex-1 items-start justify-center px-4 lg:items-center lg:px-10">
          <div className="relative z-10 -mt-8 w-full max-w-md rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60 sm:p-8 lg:mt-0">
            <h2 className="text-xl font-bold sm:text-2xl">Masuk ke Portal</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Satu pintu akses untuk seluruh layanan presensi dan informasi sekolah.
            </p>

            <form onSubmit={kirim} noValidate className="mt-6 space-y-4" aria-describedby={errorServer ? `${idForm}-error` : undefined}>
              {errorServer && (
                <div
                  id={`${idForm}-error`}
                  role="alert"
                  className="flex items-start gap-2 rounded-lg bg-badge-bahaya px-3 py-2.5 text-sm text-badge-bahaya-foreground"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" />
                  {errorServer}
                </div>
              )}

              <div className="space-y-1.5">
                {/* Label diubah dari desain ("Username") — PLAN.md Fase 4. */}
                <Label htmlFor={`${idForm}-identifier`}>Username / NIK</Label>
                <Input
                  id={`${idForm}-identifier`}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  placeholder="Username atau NIK (16 digit)"
                  aria-invalid={!!errorField.identifier}
                  aria-describedby={errorField.identifier ? `${idForm}-identifier-error` : undefined}
                  className="h-11 rounded-lg bg-muted/60"
                />
                {errorField.identifier && (
                  <p id={`${idForm}-identifier-error`} className="text-xs text-destructive">
                    {errorField.identifier}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`${idForm}-password`}>Kata Sandi</Label>
                  <button
                    type="button"
                    onClick={() => setTampilkanPassword((v) => !v)}
                    className="text-xs font-semibold text-primary hover:underline"
                    aria-controls={`${idForm}-password`}
                  >
                    {tampilkanPassword ? 'Sembunyikan' : 'Lihat'}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id={`${idForm}-password`}
                    type={tampilkanPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    aria-invalid={!!errorField.password}
                    aria-describedby={errorField.password ? `${idForm}-password-error` : undefined}
                    className="h-11 rounded-lg bg-muted/60 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setTampilkanPassword((v) => !v)}
                    aria-label={tampilkanPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {tampilkanPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errorField.password && (
                  <p id={`${idForm}-password-error`} className="text-xs text-destructive">
                    {errorField.password}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <label htmlFor={`${idForm}-ingat`} className="flex cursor-pointer items-center gap-2 text-sm whitespace-nowrap">
                  <Checkbox id={`${idForm}-ingat`} checked={ingatPerangkat} onCheckedChange={(v) => setIngatPerangkat(v === true)} />
                  Ingat perangkat ini
                </label>
                <button type="button" onClick={() => setBantuanTerbuka(true)} className="text-sm font-semibold whitespace-nowrap text-primary hover:underline">
                  Lupa kata sandi?
                </button>
              </div>

              <Button type="submit" disabled={mengirim} className="h-11 w-full rounded-lg text-sm font-semibold">
                {mengirim && <Loader2 className="size-4 animate-spin" />}
                Masuk ke Portal
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
              <span className="text-muted-foreground">Akses resmi SMP Al-Izhar</span>
              <button type="button" onClick={() => setBantuanTerbuka(true)} className="font-semibold hover:underline">
                Bantuan Tata Usaha
              </button>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground lg:px-10">
          <span>© {TAHUN_INI} SMP Islam Al-Izhar Pondok Labu</span>
          <span className="hidden sm:inline">Keamanan Sesi Portal Aktif</span>
        </footer>
      </main>

      <Dialog open={bantuanTerbuka} onOpenChange={setBantuanTerbuka}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lupa kata sandi?</DialogTitle>
            <DialogDescription>Kata sandi tidak dapat diatur ulang sendiri melalui email.</DialogDescription>
          </DialogHeader>
          {/* TODO(desain): kontak resmi Tata Usaha (Pertanyaan Terbuka #15). */}
          <div className="space-y-3 text-sm">
            <p>
              Silakan hubungi <strong>Tata Usaha SMP Islam Al-Izhar Pondok Labu</strong>. Petugas akan membuatkan kata sandi
              sementara, lalu Anda diminta menggantinya saat masuk pertama kali.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Guru: masuk dengan username yang diberikan sekolah.</li>
              <li>Orang tua: masuk dengan NIK (16 digit) yang terdaftar di sekolah.</li>
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={() => setBantuanTerbuka(false)}>Mengerti</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function KartuInfo({ judul, isi, chip, chipKuning }: { judul: string; isi: string; chip: string; chipKuning?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/10 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{judul}</p>
        <p className="text-xs text-white/75">{isi}</p>
      </div>
      <span
        className={
          chipKuning
            ? 'shrink-0 rounded-md border border-accent-yellow/60 bg-accent-yellow/20 px-2.5 py-1 text-xs font-semibold text-badge-peringatan'
            : 'shrink-0 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold'
        }
      >
        {chip}
      </span>
    </div>
  )
}

/** Ornamen garis heksagon tipis di latar hijau (dekoratif). */
function PolaHeksagon() {
  return (
    <svg className="pointer-events-none absolute -top-10 -right-24 h-[28rem] w-[28rem] text-white opacity-10" viewBox="0 0 200 200" aria-hidden="true">
      <polygon points="100,10 178,55 178,145 100,190 22,145 22,55" fill="none" stroke="currentColor" strokeWidth="1" />
      <polygon points="100,40 152,70 152,130 100,160 48,130 48,70" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 4" />
    </svg>
  )
}
