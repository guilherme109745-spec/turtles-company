import { Turtle } from 'lucide-react'
import { cn } from '@/lib/utils'
export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', light ? 'bg-white/15 text-white' : 'bg-[#1268b3] text-white')}><Turtle size={25}/></div>
    {!compact && <div><p className={cn('text-[15px] font-extrabold leading-tight tracking-tight', light ? 'text-white' : 'text-slate-900 dark:text-white')}>Turtle's Company</p><p className={cn('text-[10px] font-medium uppercase tracking-[.18em]', light ? 'text-sky-100' : 'text-slate-500')}>Nossa família, nossas histórias</p></div>}
  </div>
}
