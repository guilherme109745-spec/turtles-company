import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, parseISO, startOfDay, startOfMonth, startOfWeek, subMonths, subWeeks } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Search, Trophy, FolderKanban, Medal, CalendarDays, MapPin } from 'lucide-react'
import { useTable } from '@/hooks/useData'
import { Button, Card, EmptyState, PageHeader, Select } from '@/components/ui'
import { cn, dateTime } from '@/lib/utils'

type CalItem = { id: string; title: string; start: string; end?: string; color: string; kind: string; categoryId?: string; location?: string; path: string }
const kinds: Record<string, { label: string; icon: any; color: string }> = {
  event: { label: 'Evento', icon: CalendarDays, color: '#1268b3' }, match: { label: 'Partida', icon: Trophy, color: '#0f9f78' },
  project: { label: 'Prazo de projeto', icon: FolderKanban, color: '#7557c8' }, olympic: { label: 'Olimpíada', icon: Medal, color: '#d48616' },
  championship: { label: 'Campeonato', icon: Trophy, color: '#0f9f78' },
}
export function CalendarPage() {
  const navigate = useNavigate()
  const [cursor, setCursor] = useState(new Date())
  const [view, setView] = useState<'month'|'week'|'day'|'list'>('month')
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const { data: events = [] } = useTable<any>('events', { select: '*, event_categories(name,color)', order: 'starts_at', ascending: true })
  const { data: matches = [] } = useTable<any>('match_results', { select: '*, home:teams!home_team_id(name), away:teams!away_team_id(name), championships(name)', order: 'starts_at', ascending: true })
  const { data: projects = [] } = useTable<any>('projects', { order: 'due_on', ascending: true })
  const { data: tasks = [] } = useTable<any>('project_tasks', { select: '*, projects(name)', order: 'due_date', ascending: true })
  const { data: sports = [] } = useTable<any>('olympic_sports', { select: '*, olympiads(name)', order: 'scheduled_at', ascending: true })
  const { data: categories = [] } = useTable<any>('event_categories', { order: 'sort_order', ascending: true })
  const items = useMemo<CalItem[]>(() => {
    const all: CalItem[] = []
    events.forEach(e => all.push({ id: `event-${e.id}`, title: e.title, start: e.starts_at, end: e.ends_at, color: e.event_categories?.color || kinds.event.color, kind: 'event', categoryId: e.category_id, location: e.location, path: '/eventos' }))
    matches.filter(m => m.starts_at && m.status !== 'cancelled').forEach(m => all.push({ id: `match-${m.id}`, title: `${m.home?.name || 'Equipe'} × ${m.away?.name || 'Equipe'}`, start: m.starts_at, color: kinds.match.color, kind: 'match', location: m.location, path: `/campeonatos/${m.championship_id}` }))
    projects.filter(p => p.due_on && p.status !== 'cancelled').forEach(p => all.push({ id: `project-${p.id}`, title: `Prazo: ${p.name}`, start: `${p.due_on}T12:00:00`, color: kinds.project.color, kind: 'project', path: `/projetos/${p.id}` }))
    tasks.filter(t => t.due_date && t.status !== 'done').forEach(t => all.push({ id: `task-${t.id}`, title: `Etapa: ${t.title}`, start: `${t.due_date}T12:00:00`, color: kinds.project.color, kind: 'project', path: `/projetos/${t.project_id}` }))
    sports.filter(s => s.scheduled_at).forEach(s => all.push({ id: `sport-${s.id}`, title: `${s.name} · ${s.olympiads?.name || 'Olimpíada'}`, start: s.scheduled_at, color: kinds.olympic.color, kind: 'olympic', path: '/olimpiadas' }))
    return all.sort((a,b) => a.start.localeCompare(b.start))
  }, [events, matches, projects, tasks, sports])
  const filtered = items.filter(i => (!category || (category.startsWith('kind:') ? i.kind === category.slice(5) : i.categoryId === category)) && (!search || i.title.toLowerCase().includes(search.toLowerCase())))
  const dayItems = (d: Date) => filtered.filter(i => isSameDay(parseISO(i.start), d))
  const rangeLabel = view === 'month' ? format(cursor, "MMMM 'de' yyyy", { locale: ptBR }) : view === 'week' ? `${format(startOfWeek(cursor), 'dd/MM')} – ${format(endOfWeek(cursor), 'dd/MM/yyyy')}` : view === 'day' ? format(cursor, "EEEE, dd 'de' MMMM", { locale: ptBR }) : 'Próximos compromissos'
  function move(dir: number) { if (view === 'month') setCursor(dir > 0 ? addMonths(cursor,1) : subMonths(cursor,1)); else if (view === 'week') setCursor(dir > 0 ? addWeeks(cursor,1) : subWeeks(cursor,1)); else setCursor(addDays(cursor,dir)) }
  function Item({ item, compact = false }: { item: CalItem; compact?: boolean }) {
    const Icon = kinds[item.kind]?.icon || CalendarDays
    return <button onClick={() => navigate(item.path)} className={cn('w-full rounded-lg text-left transition hover:brightness-95', compact ? 'mb-1 truncate px-1.5 py-1 text-[11px] font-medium' : 'flex items-start gap-3 border border-slate-200 p-3 dark:border-slate-700')} style={compact ? { backgroundColor: `${item.color}18`, color: item.color } : undefined}>
      {compact ? item.title : <><span className="mt-0.5 rounded-lg p-2" style={{ backgroundColor: `${item.color}18`, color: item.color }}><Icon size={17}/></span><span className="min-w-0 flex-1"><span className="block font-semibold">{item.title}</span><span className="mt-1 block text-xs text-slate-500">{dateTime(item.start)}{item.location ? ` · ${item.location}` : ''}</span></span><span className="badge" style={{ backgroundColor: `${item.color}18`, color: item.color }}>{kinds[item.kind]?.label}</span></>}
    </button>
  }
  const monthDays = eachDayOfInterval({ start: startOfWeek(startOfMonth(cursor)), end: endOfWeek(endOfMonth(cursor)) })
  const weekDays = eachDayOfInterval({ start: startOfWeek(cursor), end: endOfWeek(cursor) })
  return <div className="fade-in">
    <PageHeader title="Calendário" description="Eventos, partidas e prazos aparecem automaticamente a partir dos seus módulos de origem." />
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-2"><Button variant="secondary" onClick={() => move(-1)}><ChevronLeft size={17}/></Button><Button variant="secondary" onClick={() => setCursor(new Date())}>Hoje</Button><Button variant="secondary" onClick={() => move(1)}><ChevronRight size={17}/></Button><h2 className="ml-2 text-base font-bold capitalize sm:text-lg">{rangeLabel}</h2></div>
        <div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16}/><input style={{ paddingLeft: 36 }} className="input sm:w-52" placeholder="Buscar no calendário" value={search} onChange={e => setSearch(e.target.value)}/></div>
          <Select value={category} onChange={e => setCategory(e.target.value)} className="sm:w-48"><option value="">Todas as categorias</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="kind:match">Partidas</option><option value="kind:project">Prazos de projetos</option><option value="kind:olympic">Olimpíadas</option></Select>
          <div className="flex rounded-xl border border-slate-300 p-1 dark:border-slate-700">{(['month','week','day','list'] as const).map(v => <button key={v} onClick={() => setView(v)} className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold', view === v ? 'bg-[#1268b3] text-white' : 'text-slate-500')}>{({month:'Mês',week:'Semana',day:'Dia',list:'Lista'}[v])}</button>)}</div>
        </div>
      </div>
      {view === 'month' && <div><div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d => <div key={d} className="p-2 text-center text-[11px] font-bold uppercase text-slate-500">{d}</div>)}</div>
        <div className="grid grid-cols-7">{monthDays.map(d => <div key={d.toISOString()} className={cn('min-h-28 border-b border-r border-slate-100 p-1.5 dark:border-slate-800 sm:min-h-32', !isSameMonth(d,cursor) && 'bg-slate-50/70 dark:bg-slate-950/40')}><button onClick={() => { setCursor(d); setView('day') }} className={cn('mb-1 flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold', isSameDay(d,new Date()) ? 'bg-[#1268b3] text-white' : 'text-slate-600 dark:text-slate-300')}>{format(d,'d')}</button><div className="hidden sm:block">{dayItems(d).slice(0,3).map(i => <Item key={i.id} item={i} compact/>)}{dayItems(d).length > 3 && <p className="px-1 text-[10px] text-slate-500">+{dayItems(d).length-3} mais</p>}</div><div className="flex gap-0.5 sm:hidden">{dayItems(d).slice(0,4).map(i => <span key={i.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: i.color }}/>)}</div></div>)}</div></div>}
      {view === 'week' && <div className="grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-800 md:grid-cols-7 md:divide-x md:divide-y-0">{weekDays.map(d => <div key={d.toISOString()} className="min-h-40 p-3"><button onClick={() => { setCursor(d); setView('day') }} className={cn('mb-3 text-sm font-bold', isSameDay(d,new Date()) && 'text-[#1268b3]')}>{format(d,'EEE dd/MM',{locale:ptBR})}</button>{dayItems(d).map(i => <Item key={i.id} item={i} compact/>)}{!dayItems(d).length && <p className="text-xs text-slate-400">Sem compromissos</p>}</div>)}</div>}
      {view === 'day' && <div className="p-4 sm:p-6">{dayItems(cursor).length ? <div className="mx-auto max-w-3xl space-y-3">{dayItems(cursor).map(i => <Item key={i.id} item={i}/>)}</div> : <EmptyState icon={CalendarDays} title="Nenhum compromisso neste dia" description="Selecione outro dia ou cadastre um evento."/>}</div>}
      {view === 'list' && <div className="p-4 sm:p-6">{filtered.filter(i => parseISO(i.start) >= startOfDay(new Date())).length ? <div className="mx-auto max-w-4xl space-y-3">{filtered.filter(i => parseISO(i.start) >= startOfDay(new Date())).map(i => <Item key={i.id} item={i}/>)}</div> : <EmptyState icon={CalendarDays} title="Nenhum compromisso futuro" description="Quando houver eventos, partidas ou prazos, eles aparecerão nesta lista."/>}</div>}
    </Card>
  </div>
}
