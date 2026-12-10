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
import { ringkasanPublik } from '@/services/umumService'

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
  const [labelTahunAjaran, setLabelTahunAjaran] = useState('')

  useEffect(() => {
    ringkasanPublik()
      .then((ringkasan) => setLabelTahunAjaran(ringkasan.tahunAjaran?.label ?? ''))
      .catch(() => setLabelTahunAjaran(''))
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

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-2 lg:bg-card">
      <PanelSambutan labelTahunAjaran={labelTahunAjaran} />

      <main className="flex min-h-screen flex-col px-6 py-10 lg:items-center lg:justify-center lg:p-10">
        {/* Di HP panel hijau disembunyikan, jadi identitas sekolah tampil di atas form. */}
        <div className="lg:hidden">
          <IdentitasSekolah varian="terang" />
        </div>

        <div className="mt-12 w-full lg:mt-0 lg:max-w-[380px]">
          <h2 className="text-[26px] font-bold tracking-tight">Masuk</h2>
          <p className="mt-1 text-sm text-muted-foreground">Gunakan username (guru/admin) atau NIK (orang tua).</p>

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
              <Label htmlFor={`${idForm}-identifier`} className="font-semibold">
                Username / NIK
              </Label>
              <Input
                id={`${idForm}-identifier`}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                placeholder="Username atau NIK 16 digit"
                aria-invalid={!!errorField.identifier}
                aria-describedby={errorField.identifier ? `${idForm}-identifier-error` : undefined}
                className="h-11 rounded-lg bg-card lg:h-[42px]"
              />
              {errorField.identifier && (
                <p id={`${idForm}-identifier-error`} className="text-xs text-destructive">
                  {errorField.identifier}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${idForm}-password`} className="font-semibold">
                Kata sandi
              </Label>
              <div className="relative">
                <Input
                  id={`${idForm}-password`}
                  type={tampilkanPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  aria-invalid={!!errorField.password}
                  aria-describedby={errorField.password ? `${idForm}-password-error` : undefined}
                  className="h-11 rounded-lg bg-card pr-11 lg:h-[42px]"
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

            <label htmlFor={`${idForm}-ingat`} className="flex w-fit cursor-pointer items-center gap-2 text-sm">
              <Checkbox id={`${idForm}-ingat`} checked={ingatPerangkat} onCheckedChange={(v) => setIngatPerangkat(v === true)} />
              Ingat perangkat ini
            </label>

            <Button type="submit" disabled={mengirim} className="h-[46px] w-full rounded-xl text-sm font-semibold shadow-sm">
              {mengirim && <Loader2 className="size-4 animate-spin" />}
              Masuk
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground lg:text-left">
            <button type="button" onClick={() => setBantuanTerbuka(true)} className="font-semibold text-primary hover:underline">
              Lupa kata sandi?
            </button>{' '}
            Hubungi admin tata usaha sekolah.
          </p>
        </div>

        {labelTahunAjaran && <p className="mt-auto pt-10 text-xs text-muted-foreground lg:hidden">{labelTahunAjaran}</p>}
      </main>

      <DialogLupaKataSandi terbuka={bantuanTerbuka} onUbah={setBantuanTerbuka} />
    </div>
  )
}

/** Panel hijau kiri (desktop saja): identitas sekolah dan penjelasan singkat aplikasi. */
function PanelSambutan({ labelTahunAjaran }: { labelTahunAjaran: string }) {
  return (
    <aside className="relative hidden overflow-hidden bg-primary px-14 py-12 text-primary-foreground lg:flex lg:flex-col">
      {/* Lingkaran samar di pojok kanan bawah sebagai hiasan. */}
      <span className="pointer-events-none absolute -right-44 -bottom-52 size-[520px] rounded-full bg-white/5" aria-hidden="true" />

      <IdentitasSekolah varian="gelap" />

      <div className="relative mt-auto max-w-md">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">
          Sistem Absensi &amp;
          <br />
          Monitoring Orang Tua
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/80">
          Kehadiran per jam pelajaran, keterlambatan, dan pengajuan izin dalam satu tempat untuk guru, admin, dan orang tua.
        </p>
      </div>

      <p className="relative mt-auto text-xs text-white/60">{labelTahunAjaran}</p>
    </aside>
  )
}

/** Logo + nama sekolah. Varian "gelap" untuk latar hijau, "terang" untuk latar abu. */
function IdentitasSekolah({ varian }: { varian: 'gelap' | 'terang' }) {
  const kotakLogo = varian === 'gelap' ? 'bg-white text-primary' : 'bg-primary text-primary-foreground'
  const teksKecil = varian === 'gelap' ? 'text-white/75' : 'text-muted-foreground'
  return (
    <div className="relative flex items-center gap-3">
      {/* TODO(desain): ganti ikon dengan logo resmi sekolah bila sudah tersedia. */}
      <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] ${kotakLogo}`}>
        <GraduationCap className="size-[18px]" />
      </span>
      <div className="leading-tight">
        <p className="text-[15px] font-bold">SMP Islam Al-Izhar</p>
        <p className={`text-xs ${teksKecil}`}>Pondok Labu</p>
      </div>
    </div>
  )
}

function DialogLupaKataSandi({ terbuka, onUbah }: { terbuka: boolean; onUbah: (terbuka: boolean) => void }) {
  return (
    <Dialog open={terbuka} onOpenChange={onUbah}>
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
          <Button onClick={() => onUbah(false)}>Mengerti</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
