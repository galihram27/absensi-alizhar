import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authService from '@/services/authService'
import type { Profil } from '@/services/authService'

type NilaiAuth = {
  user: Profil | null
  /** true selama sesi awal sedang diperiksa ke /api/auth/me */
  memuat: boolean
  login: (input: { identifier: string; password: string; ingatPerangkat: boolean }) => Promise<Profil>
  logout: () => Promise<void>
  muatUlang: () => Promise<void>
}

const AuthContext = createContext<NilaiAuth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profil | null>(null)
  const [memuat, setMemuat] = useState(true)

  const muatUlang = useCallback(async () => {
    try {
      setUser(await authService.me())
    } catch {
      // 401/403 (belum login / akun nonaktif) atau server tidak terjangkau → anggap belum login.
      setUser(null)
    }
  }, [])

  useEffect(() => {
    muatUlang().finally(() => setMemuat(false))
  }, [muatUlang])

  const login = useCallback<NilaiAuth['login']>(async (input) => {
    const profil = await authService.login(input)
    setUser(profil)
    return profil
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const nilai = useMemo(() => ({ user, memuat, login, logout, muatUlang }), [user, memuat, login, logout, muatUlang])
  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>
}

export function useAuth(): NilaiAuth {
  const nilai = useContext(AuthContext)
  if (!nilai) throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  return nilai
}
