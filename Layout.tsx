import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, CalendarDays, Users, CalendarHeart, Trophy, Medal, ChartNoAxesCombined, Award, Vote, FolderKanban, Files, Images, Settings, ShieldCheck, DatabaseBackup, Menu, X, Moon, Sun, LogOut, ChevronDown, UserCog } from 'lucide-react'
import { Logo } from './Logo'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { Avatar } from './ui'
import { cn, label } from '@/lib/utils'

const nav = [
  { to: '/', label: 'Painel', icon: LayoutDashboard, end: true },
  { to: '/calendario', label: 'Calendário', icon: CalendarDays },
  { to: '/membros', label: 'Membros', icon: Users },
  { to: '/eventos', label: 'Eventos', icon: CalendarHeart },
  { to: '/campeonatos', label: 'Campeonatos', icon: Trophy },
  { to: '/olimpiadas', label: 'Olimpíadas', icon: Medal },
  { to: '/rankings', label: 'Rankings e troféus', icon: ChartNoAxesCombined },
  { to: '/premiacoes', label: 'Premiações', icon: Award },
  { to: '/votacoes', label: 'Votações', icon: Vote },
  { to: '/projetos', label: 'Projetos', icon: FolderKanban },
  { to: '/documentos', label: 'Documentos', icon: Files },
  { to: '/galeria', label: 'Galeria', icon: Images },
]
const adminNav = [
  { to: '/admin/usuarios', label: 'Usuários e acessos', icon: UserCog },
  { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
  { to: '/admin/auditoria', label: 'Auditoria', icon: ShieldCheck },
  { to: '/admin/backup', label: 'Backup e exportação', icon: DatabaseBackup },
]
function NavItems({ close }: { close?: () => void }) {
  const { profile } = useAuth()
  const item = (to: string, text: string, Icon: any, end?: boolean) => <NavLink key={to} to={to} end={end} onClick={close} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-[#1268b3] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800')}>
    <Icon size={18}/><span>{text}</span>
  </NavLink>
  return <nav className="flex flex-col gap-1">
    {nav.map(n => item(n.to, n.label, n.icon, n.end))}
    {profile?.role === 'admin' && <><p className="mb-1 mt-5 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Administração</p>{adminNav.map(n => item(n.to, n.label, n.icon))}</>}
  </nav>
}
export function AppLayout() {
  const [mobile, setMobile] = useState(false)
  const [menu, setMenu] = useState(false)
  const { profile, signOut } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  return <div className="min-h-screen bg-[#f4f8fc] dark:bg-[#07111f]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:flex">
      <div className="px-2 py-3"><Logo /></div>
      <div className="scrollbar mt-5 flex-1 overflow-y-auto pr-1"><NavItems /></div>
      <p className="px-3 pt-4 text-[11px] text-slate-400">Dados privados da família</p>
    </aside>
    {mobile && <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setMobile(false)} />}
    <aside className={cn('fixed inset-y-0 left-0 z-50 w-72 bg-white p-4 transition-transform dark:bg-slate-950 lg:hidden', mobile ? 'translate-x-0' : '-translate-x-full')}>
      <div className="flex items-center justify-between"><Logo /><button onClick={() => setMobile(false)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20}/></button></div>
      <div className="scrollbar mt-5 h-[calc(100vh-90px)] overflow-y-auto"><NavItems close={() => setMobile(false)} /></div>
    </aside>
    <div className="lg:pl-64">
      <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-6">
        <button onClick={() => setMobile(true)} className="rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"><Menu size={22}/></button>
        <div className="hidden lg:block"><p className="text-sm font-medium text-slate-500">Bem-vindo(a) à nossa casa digital</p></div>
        <div className="flex items-center gap-2">
          <button onClick={toggle} title="Alternar tema" className="rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
          <div className="relative">
            <button onClick={() => setMenu(v => !v)} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <Avatar name={profile?.full_name} src={profile?.avatar_url} size={35}/><ChevronDown size={15} className="text-slate-400"/>
            </button>
            {menu && <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-3 py-3 dark:border-slate-800"><p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{profile?.full_name}</p><p className="truncate text-xs text-slate-500">{profile?.email}</p><span className="badge mt-2 bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">{label(profile?.role)}</span></div>
              <button onClick={async () => { await signOut(); navigate('/entrar') }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"><LogOut size={16}/>Sair</button>
            </div>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  </div>
}
export function AdminRoute({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  if (profile?.role !== 'admin') return <div className="card p-10 text-center"><ShieldCheck className="mx-auto mb-3 text-slate-400" size={36}/><h2 className="font-bold">Acesso restrito</h2><p className="mt-1 text-sm text-slate-500">Esta área é exclusiva para administradores.</p></div>
  return <>{children}</>
}
