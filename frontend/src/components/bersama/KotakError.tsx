import { Button } from '@/components/ui/button'

export function KotakError({ pesan, onCobaLagi }: { pesan: string; onCobaLagi: () => void }) {
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
      {pesan}
      <Button variant="outline" size="sm" onClick={onCobaLagi}>
        Coba lagi
      </Button>
    </div>
  )
}
