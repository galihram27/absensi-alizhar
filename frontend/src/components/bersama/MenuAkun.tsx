import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { KeyRound, LogOut, User } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/AuthContext'
import { cn } from '@/lib/utils'

/** Avatar di header: membuka menu Ganti Password & Keluar. */
export function MenuAkun({ pemicu, className }: { pemicu?: ReactNode; className?: string }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menu akun"
        className={cn('rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      >
        {pemicu ?? (
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <User className="size-5" />
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-semibold">{user?.nama}</span>
          <span className="block truncate text-xs text-muted-foreground">{user?.username ?? 'Orang Tua'}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/ganti-password')}>
          <KeyRound className="size-4" />
          Ganti Password
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void keluar()} variant="destructive">
          <LogOut className="size-4" />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
