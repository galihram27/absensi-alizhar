import { createBrowserRouter } from 'react-router'
import Beranda from '@/pages/publik/Beranda'

// Semua route aplikasi. Guard per role (ProtectedRoute) ditambahkan di Fase 4.
export const router = createBrowserRouter([
  { path: '/', element: <Beranda /> },
])
