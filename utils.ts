import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
export const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
export const currency = (value: number | string | null | undefined) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0))
export const date = (value?: string | null, pattern = 'dd/MM/yyyy') => {
  if (!value) return '—'
  try { return format(parseISO(value), pattern, { locale: ptBR }) } catch { return '—' }
}
export const dateTime = (value?: string | null) => date(value, "dd/MM/yyyy 'às' HH:mm")
export const toDateTimeLocal = (value?: string | null) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}
export const fromDateTimeLocal = (value?: string | null) => value ? new Date(value).toISOString() : null
export const initials = (name?: string | null) => (name || '?').split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()
export const statusLabel: Record<string, string> = {
  planned: 'Planejado', active: 'Ativo', ongoing: 'Em andamento', finished: 'Encerrado', cancelled: 'Cancelado',
  scheduled: 'Agendado', paused: 'Pausado', draft: 'Rascunho', open: 'Aberta', closed: 'Encerrada',
  todo: 'A fazer', in_progress: 'Em andamento', blocked: 'Bloqueada', done: 'Concluída',
  admin: 'Administrador', family: 'Familiar', activity_manager: 'Responsável por atividade',
  gold: 'Ouro', silver: 'Prata', bronze: 'Bronze', league: 'Pontos corridos', knockout: 'Mata-mata',
  groups: 'Grupos', mixed: 'Misto', income: 'Receita', expense: 'Despesa', general: 'Geral',
}
export const label = (value?: string | null) => value ? (statusLabel[value] || value) : '—'
export const downloadBlob = (content: BlobPart, filename: string, type = 'application/json') => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const toCSV = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return ''
  const keys = [...new Set(rows.flatMap(Object.keys))]
  const esc = (v: unknown) => `"${String(v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : v).replaceAll('"', '""')}"`
  return [keys.map(esc).join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n')
}
