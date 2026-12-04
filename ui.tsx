import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Loader2, Search, X, Inbox, type LucideIcon } from 'lucide-react'
import { cn, initials } from '@/lib/utils'

export function Button({ className, variant = 'primary', loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; loading?: boolean }) {
  return <button className={cn(variant === 'primary' ? 'btn-primary' : variant === 'danger' ? 'btn-danger' : variant === 'ghost' ? 'btn text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800' : 'btn-secondary', className)} disabled={props.disabled || loading} {...props}>
    {loading && <Loader2 size={16} className="animate-spin" />}{children}
  </button>
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cn('input', props.className)} /> }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={cn('input min-h-24 resize-y', props.className)} /> }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={cn('input', props.className)} /> }
export function Field({ label, children, hint, required }: { label: string; children: ReactNode; hint?: string; required?: boolean }) {
  return <label className="block"><span className="label">{label}{required && <span className="text-rose-500"> *</span>}</span>{children}{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>
}
export function Card({ children, className }: { children: ReactNode; className?: string }) { return <div className={cn('card', className)}>{children}</div> }
export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div><h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{title}</h1>
      {description && <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">{description}</p>}</div>
    {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
  </div>
}
export function EmptyState({ title = 'Nada por aqui ainda', description, action, icon: Icon = Inbox }: { title?: string; description?: string; action?: ReactNode; icon?: LucideIcon }) {
  return <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    <div className="mb-4 rounded-2xl bg-sky-50 p-4 text-[#1268b3] dark:bg-sky-950/50 dark:text-sky-300"><Icon size={28}/></div>
    <h3 className="font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
    {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
}
export function Spinner({ text = 'Carregando…' }: { text?: string }) {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><Loader2 className="animate-spin" size={19}/>{text}</div>
}
export function Modal({ open, onClose, title, children, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: 'md' | 'lg' | 'xl' }) {
  if (!open) return null
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={onClose}>
    <div className={cn('fade-in max-h-[92vh] w-full overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl', size === 'md' ? 'max-w-xl' : size === 'lg' ? 'max-w-3xl' : 'max-w-5xl')} onMouseDown={e => e.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        <button className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={onClose}><X size={20}/></button>
      </div>
      <div className="scrollbar max-h-[calc(92vh-70px)] overflow-y-auto p-5">{children}</div>
    </div>
  </div>
}
export function SearchInput({ value, onChange, placeholder = 'Buscar…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <div className="relative"><Search className="pointer-events-none absolute left-3 top-3 text-slate-400" size={17}/><input style={{ paddingLeft: 36 }} className="input" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}/></div>
}
export function Avatar({ name, src, size = 38 }: { name?: string | null; src?: string | null; size?: number }) {
  return <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-100 to-blue-200 font-bold text-[#1268b3] dark:from-sky-900 dark:to-blue-950 dark:text-sky-200" style={{ width: size, height: size, fontSize: size * .34 }}>
    {src ? <img src={src} alt="" className="h-full w-full object-cover"/> : initials(name)}
  </div>
}
export function StatCard({ title, value, icon: Icon, hint, tone = 'blue' }: { title: string; value: ReactNode; icon: LucideIcon; hint?: string; tone?: 'blue' | 'green' | 'amber' | 'violet' }) {
  const tones = { blue: 'bg-sky-50 text-[#1268b3] dark:bg-sky-950/50 dark:text-sky-300', green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300', amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300', violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300' }
  return <Card className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div><div className={cn('rounded-xl p-3', tones[tone])}><Icon size={22}/></div></div></Card>
}
export function BadgeStatus({ value }: { value?: string | null }) {
  const colors: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300', ongoing: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300', open: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300', done: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    finished: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', closed: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300', blocked: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    planned: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300', scheduled: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300', draft: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  }
  return <span className={cn('badge', colors[value || ''] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{value === 'gold' ? '🥇' : value === 'silver' ? '🥈' : value === 'bronze' ? '🥉' : null}{value ? (({ planned:'Planejado',active:'Ativo',ongoing:'Em andamento',finished:'Encerrado',cancelled:'Cancelado',scheduled:'Agendado',paused:'Pausado',draft:'Rascunho',open:'Aberta',closed:'Encerrada',todo:'A fazer',in_progress:'Em andamento',blocked:'Bloqueada',done:'Concluída',gold:'Ouro',silver:'Prata',bronze:'Bronze' } as Record<string,string>)[value] || value) : '—'}</span>
}
