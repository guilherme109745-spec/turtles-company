import { Link } from 'react-router-dom'
import { addMonths, differenceInCalendarDays, format, getMonth, getYear, parseISO, setYear } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarDays, Users, Trophy, Cake, FolderKanban, Vote, ArrowRight, Plus, CalendarHeart } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTable } from '@/hooks/useData'
import { BadgeStatus, Button, Card, EmptyState, PageHeader, StatCard } from '@/components/ui'
import { date, dateTime } from '@/lib/utils'
import { useTheme } from '@/contexts/ThemeContext'

export function Dashboard() {
  const { theme } = useTheme()
  const { data: members = [] } = useTable<any>('family_members', { order: 'full_name', ascending: true, filters: { archived_at: null } })
  const { data: events = [] } = useTable<any>('events', { select: '*, event_categories(name,color)', order: 'starts_at', ascending: true })
  const { data: championships = [] } = useTable<any>('championships', { order: 'season_year' })
  const { data: projects = [] } = useTable<any>('projects', { order: 'due_on', ascending: true })
  const { data: elections = [] } = useTable<any>('elections', { order: 'ends_at', ascending: true })
  const now = new Date()
  const upcoming = events.filter(e => e.status === 'scheduled' && new Date(e.starts_at) >= now)
  const ongoing = championships.filter(c => c.status === 'ongoing')
  const activeProjects = projects.filter(p => p.status === 'active')
  const openVotes = elections.filter(e => e.status === 'open' && new Date(e.starts_at) <= now && new Date(e.ends_at) >= now)
  const birthdays = members.filter(m => m.birth_date).map(m => {
    const birth = parseISO(m.birth_date); let next = setYear(birth, getYear(now))
    if (differenceInCalendarDays(next, now) < 0) next = setYear(birth, getYear(now) + 1)
    return { ...m, next, days: differenceInCalendarDays(next, now), age: getYear(next) - getYear(birth) }
  }).filter(m => m.days <= 30).sort((a, b) => a.days - b.days).slice(0, 5)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(now, i))
  const chartData = months.map(m => ({ month: format(m, 'MMM', { locale: ptBR }), eventos: events.filter(e => getMonth(parseISO(e.starts_at)) === getMonth(m) && getYear(parseISO(e.starts_at)) === getYear(m) && e.status !== 'cancelled').length }))
  const hasChart = chartData.some(d => d.eventos > 0)

  return <div className="fade-in">
    <PageHeader title="Painel da família" description="Um retrato do que está acontecendo — sempre calculado a partir dos registros reais." action={<Link to="/eventos" className="btn-primary"><Plus size={17}/>Novo evento</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <StatCard title="Membros" value={members.length} icon={Users} hint="cadastros ativos" />
      <StatCard title="Próximos eventos" value={upcoming.length} icon={CalendarDays} tone="violet" />
      <StatCard title="Campeonatos" value={ongoing.length} icon={Trophy} hint="em andamento" tone="amber" />
      <StatCard title="Aniversários" value={birthdays.length} icon={Cake} hint="nos próximos 30 dias" tone="green" />
      <StatCard title="Projetos ativos" value={activeProjects.length} icon={FolderKanban} tone="violet" />
      <StatCard title="Votações abertas" value={openVotes.length} icon={Vote} tone="green" />
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-3">
      <Card className="p-5 xl:col-span-2"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900 dark:text-white">Agenda dos próximos meses</h2><p className="text-xs text-slate-500">Eventos cadastrados por mês</p></div><Link to="/calendario" className="text-sm font-semibold text-[#1268b3]">Abrir calendário</Link></div>
        {hasChart ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'}/><XAxis dataKey="month" tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12 }}/><YAxis allowDecimals={false} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12 }}/><Tooltip contentStyle={{ borderRadius: 12, border: 'none', background: theme === 'dark' ? '#0f172a' : '#fff' }}/><Bar dataKey="eventos" name="Eventos" fill="#1268b3" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer></div> : <EmptyState icon={CalendarDays} title="Nenhum evento nos próximos meses" description="O gráfico será preenchido quando eventos reais forem cadastrados." />}
      </Card>
      <Card className="p-5"><h2 className="font-bold text-slate-900 dark:text-white">Aniversariantes</h2><p className="text-xs text-slate-500">Próximos 30 dias</p>
        {birthdays.length ? <div className="mt-4 space-y-3">{birthdays.map(m => <div key={m.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950"><Cake size={19}/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.full_name}</p><p className="text-xs text-slate-500">{m.days === 0 ? 'É hoje!' : m.days === 1 ? 'Amanhã' : `Em ${m.days} dias`} · {m.age} anos</p></div><span className="text-xs font-semibold text-slate-500">{format(m.next, 'dd/MM')}</span></div>)}</div> : <EmptyState icon={Cake} title="Nenhum aniversário próximo" description="Cadastre datas de nascimento no cadastro de membros." />}
      </Card>
    </div>
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">Próximos eventos</h2><Link to="/eventos" className="text-sm font-semibold text-[#1268b3]">Ver todos</Link></div>
        {upcoming.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{upcoming.slice(0,5).map(e => <Link to="/calendario" key={e.id} className="flex items-center gap-4 p-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"><div className="w-12 rounded-xl bg-sky-50 py-2 text-center text-[#1268b3] dark:bg-sky-950"><p className="text-lg font-bold leading-none">{format(parseISO(e.starts_at), 'dd')}</p><p className="mt-1 text-[10px] uppercase">{format(parseISO(e.starts_at), 'MMM', { locale: ptBR })}</p></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{e.title}</p><p className="text-xs text-slate-500">{dateTime(e.starts_at)}{e.location ? ` · ${e.location}` : ''}</p></div><ArrowRight size={16} className="text-slate-400"/></Link>)}</div> : <EmptyState icon={CalendarHeart} title="Nenhum evento cadastrado" description="Os próximos compromissos da família aparecerão aqui." action={<Link to="/eventos" className="btn-primary">Cadastrar evento</Link>}/>}
      </Card>
      <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">Projetos em andamento</h2><Link to="/projetos" className="text-sm font-semibold text-[#1268b3]">Ver todos</Link></div>
        {activeProjects.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{activeProjects.slice(0,5).map(p => <Link to={`/projetos/${p.id}`} key={p.id} className="block p-5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{p.name}</p><BadgeStatus value={p.status}/></div><p className="mt-1 line-clamp-2 text-sm text-slate-500">{p.objective || 'Sem objetivo descrito.'}</p>{p.due_on && <p className="mt-3 text-xs text-slate-500">Prazo: {date(p.due_on)}</p>}</Link>)}</div> : <EmptyState icon={FolderKanban} title="Nenhum projeto ativo" description="Crie um projeto e acompanhe suas etapas por aqui." action={<Link to="/projetos" className="btn-primary">Criar projeto</Link>}/>}
      </Card>
    </div>
  </div>
}
