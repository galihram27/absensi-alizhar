import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function TombolAjukanIzin({ label = 'Ajukan Izin', className }: { label?: string; className?: string }) {
  return (
    <Button asChild className={cn('h-10 rounded-lg font-semibold', className)}>
      <Link to="/orang-tua/izin">
        <Plus className="size-4" />
        {label}
      </Link>
    </Button>
  )
}
