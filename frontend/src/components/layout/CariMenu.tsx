import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ItemMenu } from './PortalShell'

/**
 * Kotak "Cari menu…" di topbar. Hanya mencari nama menu di sidebar (tanpa memanggil backend);
 * Ctrl+K memfokuskan kotak ini dari mana saja.
 */
export function CariMenu({ menu }: { menu: ItemMenu[] }) {
  const navigate = useNavigate()
  const idDaftar = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [kataKunci, setKataKunci] = useState('')
  const [terbuka, setTerbuka] = useState(false)
  const [indeksAktif, setIndeksAktif] = useState(0)

  const hasil = menu.filter((item) => item.label.toLowerCase().includes(kataKunci.trim().toLowerCase()))

  useEffect(() => {
    function pintasan(e: globalThis.KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', pintasan)
    return () => window.removeEventListener('keydown', pintasan)
  }, [])

  function buka(item: ItemMenu) {
    navigate(item.ke)
    setKataKunci('')
    setTerbuka(false)
    inputRef.current?.blur()
  }

  function tanganiTombol(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndeksAktif((i) => Math.min(i + 1, hasil.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndeksAktif((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && hasil[indeksAktif]) {
      e.preventDefault()
      buka(hasil[indeksAktif])
    } else if (e.key === 'Escape') {
      setTerbuka(false)
      inputRef.current?.blur()
    }
  }

  return (
    <div className="relative w-full max-w-90">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        type="text"
        value={kataKunci}
        onChange={(e) => {
          setKataKunci(e.target.value)
          setIndeksAktif(0)
          setTerbuka(true)
        }}
        onFocus={() => setTerbuka(true)}
        // Jeda kecil agar klik pada hasil sempat diproses sebelum daftar ditutup.
        onBlur={() => setTimeout(() => setTerbuka(false), 120)}
        onKeyDown={tanganiTombol}
        placeholder="Cari menu…"
        aria-label="Cari menu"
        role="combobox"
        aria-expanded={terbuka}
        aria-controls={idDaftar}
        className="h-10 w-full rounded-[10px] border border-transparent bg-surface pr-16 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-input focus:bg-card"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md border border-input bg-card px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">
        Ctrl K
      </kbd>

      {terbuka && (
        <ul
          id={idDaftar}
          role="listbox"
          className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg"
        >
          {hasil.length === 0 && <li className="px-3 py-2.5 text-sm text-muted-foreground">Menu tidak ditemukan.</li>}
          {hasil.map((item, i) => {
            const Ikon = item.ikon
            return (
              <li
                key={item.ke}
                role="option"
                aria-selected={i === indeksAktif}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => buka(item)}
                onMouseEnter={() => setIndeksAktif(i)}
                className={cn('flex cursor-pointer items-center gap-3 px-3 py-2 text-sm', i === indeksAktif && 'bg-muted')}
              >
                <Ikon className="size-4 text-muted-foreground" />
                {item.label}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
