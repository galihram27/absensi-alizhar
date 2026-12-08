import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router'
import { Loader2 } from 'lucide-react'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { GuruLayout } from '@/components/layout/GuruLayout'
import { OrangTuaLayout } from '@/components/layout/OrangTuaLayout'
import { PiketLayout } from '@/components/layout/PiketLayout'
import { useAuth } from '@/lib/AuthContext'
import GantiPassword from '@/pages/publik/GantiPassword'
import { Terlarang, TidakDitemukan } from '@/pages/publik/HalamanStatus'
import Login from '@/pages/publik/Login'
import DashboardAdmin from '@/pages/admin/Dashboard'
import PengelolaanData from '@/pages/admin/PengelolaanData'
import DataOrangTua from '@/pages/admin/DataOrangTua'
import DashboardOrangTua from '@/pages/orang-tua/Dashboard'
import KehadiranPresensi from '@/pages/orang-tua/KehadiranPresensi'
import RiwayatPresensi from '@/pages/orang-tua/RiwayatPresensi'
import PengajuanIzinAdmin from '@/pages/admin/PengajuanIzin'
import VerifikasiIzin from '@/pages/guru-ampu/VerifikasiIzin'
import PengajuanIzinOrangTua from '@/pages/orang-tua/PengajuanIzin'
import KelolaAkun from '@/pages/admin/KelolaAkun'
import Laporan from '@/pages/admin/Laporan'
import DashboardGuru from '@/pages/guru-ampu/Dashboard'
import JadwalMengajar from '@/pages/guru-ampu/JadwalMengajar'
import AbsensiPelajaran from '@/pages/guru-ampu/AbsensiPelajaran'
import PilihSesiAbsensi from '@/pages/guru-ampu/PilihSesiAbsensi'
import RiwayatAbsensi from '@/pages/guru-ampu/RiwayatAbsensi'
import DashboardPiket from '@/pages/guru-piket/Dashboard'
import CatatKeterlambatan from '@/pages/guru-piket/CatatKeterlambatan'
import RiwayatPembinaan from '@/pages/guru-piket/RiwayatPembinaan'
import { berandaRole, type Profil, type Role } from '@/services/authService'

function LayarMemuat() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface" role="status" aria-live="polite">
      <Loader2 className="size-8 animate-spin text-primary" />
      <span className="sr-only">Memuat…</span>
    </div>
  )
}

/**
 * Penjaga rute: wajib login, role sesuai, dan (bila ada) syarat tambahan.
 * Role lain diarahkan ke beranda role-nya; akun yang wajib ganti password diarahkan ke /ganti-password.
 */
function ProtectedRoute({ roles, syarat, children }: { roles: Role[]; syarat?: (u: Profil) => boolean; children?: ReactNode }) {
  const { user, memuat } = useAuth()
  const location = useLocation()

  if (memuat) return <LayarMemuat />
  if (!user) return <Navigate to="/login" replace state={{ dari: location.pathname + location.search }} />
  if (user.harusGantiPassword) return <Navigate to="/ganti-password" replace />
  if (!roles.includes(user.role)) return <Navigate to={berandaRole(user.role)} replace />
  if (syarat && !syarat(user)) return <Terlarang />
  return children ?? <Outlet />
}

/** /login: bila sudah masuk, langsung ke beranda role. */
function HanyaTamu({ children }: { children: ReactNode }) {
  const { user, memuat } = useAuth()
  if (memuat) return <LayarMemuat />
  if (user) return <Navigate to={user.harusGantiPassword ? '/ganti-password' : berandaRole(user.role)} replace />
  return children
}

function WajibLogin({ children }: { children: ReactNode }) {
  const { user, memuat } = useAuth()
  if (memuat) return <LayarMemuat />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function BerandaAkar() {
  const { user, memuat } = useAuth()
  if (memuat) return <LayarMemuat />
  return <Navigate to={user ? berandaRole(user.role) : '/login'} replace />
}

export const router = createBrowserRouter([
  { path: '/', element: <BerandaAkar /> },
  { path: '/login', element: <HanyaTamu><Login /></HanyaTamu> },
  { path: '/ganti-password', element: <WajibLogin><GantiPassword /></WajibLogin> },

  {
    path: '/admin',
    element: <ProtectedRoute roles={['ADMIN']}><AdminLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardAdmin /> },
      { path: 'data', element: <PengelolaanData /> },
      { path: 'orang-tua', element: <DataOrangTua /> },
      { path: 'akun', element: <KelolaAkun /> },
      { path: 'laporan', element: <Laporan /> },
      { path: 'izin', element: <PengajuanIzinAdmin /> },
    ],
  },
  {
    path: '/guru',
    element: <ProtectedRoute roles={['GURU']}><GuruLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardGuru /> },
      { path: 'jadwal', element: <JadwalMengajar /> },
      { path: 'absensi', element: <PilihSesiAbsensi /> },
      { path: 'absensi/:idJadwal', element: <AbsensiPelajaran /> },
      { path: 'riwayat', element: <RiwayatAbsensi /> },
      {
        path: 'verifikasi-izin',
        element: (
          <ProtectedRoute roles={['GURU']} syarat={(u) => u.isWaliKelas}>
            <VerifikasiIzin />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '/piket',
    element: <ProtectedRoute roles={['GURU']} syarat={(u) => u.isGuruPiket}><PiketLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardPiket /> },
      { path: 'catat', element: <CatatKeterlambatan /> },
      { path: 'riwayat', element: <RiwayatPembinaan /> },
    ],
  },
  {
    path: '/orang-tua',
    element: <ProtectedRoute roles={['ORANG_TUA']}><OrangTuaLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardOrangTua /> },
      { path: 'kehadiran', element: <KehadiranPresensi /> },
      { path: 'riwayat', element: <RiwayatPresensi /> },
      { path: 'izin', element: <PengajuanIzinOrangTua /> },
    ],
  },

  { path: '*', element: <TidakDitemukan /> },
])
