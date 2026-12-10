import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function TombolAjukanIzin({ label = 'Ajukan izin', variant = 'default', className }: { label?: string; variant?: 'default' | 'outline'; className?: string }) {
  return (
    <Button asChild variant={variant} className={cn('h-10 rounded-[10px]', variant === 'outline' && 'bg-card', className)}>
      <Link to="/orang-tua/izin">
        <Plus className="size-4" />
        {label}
      </Link>
    </Button>
  )
}
