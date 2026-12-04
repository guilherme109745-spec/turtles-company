import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout, AdminRoute } from '@/components/Layout'
import { Spinner } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { configured } from '@/lib/supabase'
import { LoginPage, SignupPage, ForgotPasswordPage, ResetPasswordPage, SetupPage } from '@/pages/AuthPages'
import { Dashboard } from '@/pages/Dashboard'
import { CalendarPage } from '@/pages/CalendarPage'
import { MembersPage } from '@/pages/MembersPage'
import { EventsPage } from '@/pages/EventsPage'
import { ChampionshipsPage } from '@/pages/ChampionshipsPage'
import { ChampionshipDetail } from '@/pages/ChampionshipDetail'
import { OlympicsPage } from '@/pages/OlympicsPage'
import { OlympicDetail } from '@/pages/OlympicDetail'
import { RankingsPage } from '@/pages/RankingsPage'
import { AwardsPage } from '@/pages/AwardsPage'
import { ElectionsPage, ElectionDetail } from '@/pages/VotingPages'
import { DocumentsPage } from '@/pages/DocumentsPage'
import { GalleryPage } from '@/pages/GalleryPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProjectDetail } from '@/pages/ProjectDetail'
import { UsersAdminPage, SettingsPage, AuditPage, BackupPage } from '@/pages/AdminPages'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth(); const location = useLocation()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner text="Abrindo o espaço da família…"/></div>
  if (!session) return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname)}`} replace />
  return <>{children}</>
}
function NotFound() { return <div className="card p-10 text-center"><h1 className="text-2xl font-bold">Página não encontrada</h1><p className="mt-2 text-sm text-slate-500">O endereço pode ter mudado.</p><a href="/" className="btn-primary mt-5">Voltar ao painel</a></div> }
export default function App() {
  if (!configured) return <SetupPage />
  return <Routes>
    <Route path="/entrar" element={<LoginPage/>}/><Route path="/cadastro" element={<SignupPage/>}/><Route path="/recuperar-senha" element={<ForgotPasswordPage/>}/><Route path="/redefinir-senha" element={<ResetPasswordPage/>}/>
    <Route path="/" element={<RequireAuth><AppLayout/></RequireAuth>}>
      <Route index element={<Dashboard />} />
      <Route path="calendario" element={<CalendarPage />} />
      <Route path="membros" element={<MembersPage />} />
      <Route path="eventos" element={<EventsPage />} />
      <Route path="campeonatos" element={<ChampionshipsPage/>}/><Route path="campeonatos/:id" element={<ChampionshipDetail/>}/>
      <Route path="olimpiadas" element={<OlympicsPage/>}/><Route path="olimpiadas/:id" element={<OlympicDetail/>}/>
      <Route path="rankings" element={<RankingsPage/>}/><Route path="premiacoes" element={<AwardsPage/>}/>
      <Route path="votacoes" element={<ElectionsPage/>}/><Route path="votacoes/:id" element={<ElectionDetail/>}/>
      <Route path="documentos" element={<DocumentsPage/>}/><Route path="galeria" element={<GalleryPage/>}/>
      <Route path="projetos" element={<ProjectsPage/>}/><Route path="projetos/:id" element={<ProjectDetail/>}/>
      <Route path="admin/usuarios" element={<AdminRoute><UsersAdminPage/></AdminRoute>}/><Route path="admin/configuracoes" element={<AdminRoute><SettingsPage/></AdminRoute>}/><Route path="admin/auditoria" element={<AdminRoute><AuditPage/></AdminRoute>}/><Route path="admin/backup" element={<AdminRoute><BackupPage/></AdminRoute>}/>
      <Route path="*" element={<NotFound/>}/>
    </Route>
  </Routes>
}
