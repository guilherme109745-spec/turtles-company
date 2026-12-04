import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button, Field, Input } from '@/components/ui'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/Toast'
import { supabase } from '@/lib/supabase'

function Shell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return <div className="flex min-h-screen bg-white dark:bg-slate-950">
    <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0b4f89] via-[#1268b3] to-[#168bd2] p-12 text-white lg:flex">
      <div className="absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10"/><div className="absolute -bottom-36 -left-20 h-[480px] w-[480px] rounded-full bg-sky-300/10"/>
      <Logo light/><div className="relative"><h1 className="max-w-lg text-4xl font-bold leading-tight">A história da nossa família, toda em um só lugar.</h1><p className="mt-5 max-w-md text-lg text-sky-100">Eventos, competições, conquistas, projetos e memórias — organizados por nós, para nós.</p></div>
      <p className="relative text-sm text-sky-100">Um espaço privado para guardar o que realmente importa.</p>
    </div>
    <div className="flex flex-1 items-center justify-center p-6 sm:p-10"><div className="w-full max-w-md"><div className="mb-10 lg:hidden"><Logo /></div><h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2><p className="mb-7 mt-2 text-sm text-slate-500">{subtitle}</p>{children}</div></div>
  </div>
}
export function LoginPage() {
  const { signIn } = useAuth(); const { toast } = useToast(); const navigate = useNavigate(); const [params] = useSearchParams()
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false)
  async function submit(e: React.FormEvent) { e.preventDefault(); setLoading(true); try { await signIn(email, password); navigate(params.get('next') || '/') } catch (e: any) { toast(e.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : e.message, 'error') } finally { setLoading(false) } }
  return <Shell title="Que bom ver você" subtitle="Entre para acessar o espaço da família.">
    <form onSubmit={submit} className="space-y-4"><Field label="E-mail" required><Input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="voce@email.com"/></Field>
      <Field label="Senha" required><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"/></Field>
      <div className="text-right"><Link to="/recuperar-senha" className="text-sm font-medium text-[#1268b3] hover:underline">Esqueci minha senha</Link></div>
      <Button className="w-full" loading={loading}>Entrar</Button></form>
    <p className="mt-7 text-center text-sm text-slate-500">Ainda não tem acesso? <Link to="/cadastro" className="font-semibold text-[#1268b3] hover:underline">Criar conta</Link></p>
  </Shell>
}
export function SignupPage() {
  const { signUp } = useAuth(); const { toast } = useToast(); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false); const [sent, setSent] = useState(false)
  async function submit(e: React.FormEvent) { e.preventDefault(); if (password.length < 8) return toast('Use uma senha com pelo menos 8 caracteres.', 'error'); setLoading(true); try { const r = await signUp(email, password, name); if (r.needsConfirmation) setSent(true); else location.href = '/' } catch (e: any) { toast(e.message, 'error') } finally { setLoading(false) } }
  if (sent) return <Shell title="Confirme seu e-mail" subtitle="Falta só um passo."><div className="rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/30"><Mail className="mx-auto text-emerald-600" size={36}/><p className="mt-4 text-sm text-slate-600 dark:text-slate-300">Enviamos um link de confirmação para <strong>{email}</strong>. Abra seu e-mail para ativar a conta.</p></div><Link to="/entrar" className="btn-secondary mt-6 w-full"><ArrowLeft size={16}/>Voltar ao login</Link></Shell>
  return <Shell title="Criar sua conta" subtitle="O primeiro usuário cadastrado se torna administrador.">
    <form onSubmit={submit} className="space-y-4"><Field label="Nome completo" required><Input value={name} onChange={e => setName(e.target.value)} required autoComplete="name"/></Field><Field label="E-mail" required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email"/></Field><Field label="Senha" required hint="Mínimo de 8 caracteres."><Input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" minLength={8}/></Field><Button className="w-full" loading={loading}>Criar conta</Button></form>
    <p className="mt-7 text-center text-sm text-slate-500">Já tem conta? <Link to="/entrar" className="font-semibold text-[#1268b3] hover:underline">Entrar</Link></p>
  </Shell>
}
export function ForgotPasswordPage() {
  const { resetPassword } = useAuth(); const { toast } = useToast(); const [email, setEmail] = useState(''); const [sent, setSent] = useState(false); const [loading, setLoading] = useState(false)
  async function submit(e: React.FormEvent) { e.preventDefault(); setLoading(true); try { await resetPassword(email); setSent(true) } catch (e: any) { toast(e.message, 'error') } finally { setLoading(false) } }
  return <Shell title="Recuperar senha" subtitle="Enviaremos um link seguro para o seu e-mail.">
    {sent ? <div className="rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/30"><CheckCircle2 className="mx-auto text-emerald-600" size={36}/><p className="mt-4 text-sm text-slate-600 dark:text-slate-300">Se houver uma conta para <strong>{email}</strong>, o link de recuperação chegará em instantes.</p></div> : <form onSubmit={submit} className="space-y-4"><Field label="E-mail da conta" required><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required/></Field><Button className="w-full" loading={loading}>Enviar link de recuperação</Button></form>}
    <Link to="/entrar" className="btn-secondary mt-6 w-full"><ArrowLeft size={16}/>Voltar ao login</Link>
  </Shell>
}
export function ResetPasswordPage() {
  const { toast } = useToast(); const navigate = useNavigate(); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(false)
  async function submit(e: React.FormEvent) { e.preventDefault(); if (password.length < 8) return toast('Use pelo menos 8 caracteres.', 'error'); setLoading(true); const { error } = await supabase.auth.updateUser({ password }); setLoading(false); if (error) toast(error.message, 'error'); else { toast('Senha atualizada. Entre com a nova senha.'); await supabase.auth.signOut(); navigate('/entrar') } }
  return <Shell title="Definir nova senha" subtitle="Escolha uma senha segura para sua conta."><form onSubmit={submit} className="space-y-4"><Field label="Nova senha" required><Input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} autoComplete="new-password"/></Field><Button className="w-full" loading={loading}>Atualizar senha</Button></form></Shell>
}
export function SetupPage() {
  return <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-6 dark:bg-slate-950"><div className="card w-full max-w-2xl p-8"><Logo /><h1 className="mt-8 text-2xl font-bold">Falta conectar o Supabase</h1><p className="mt-2 text-sm leading-6 text-slate-500">O aplicativo está pronto para usar o banco central, mas as variáveis públicas do projeto ainda não foram configuradas. Nenhum dado fictício será exibido.</p><ol className="mt-6 list-decimal space-y-3 pl-5 text-sm text-slate-600 dark:text-slate-300"><li>Crie um projeto em <strong>supabase.com</strong>.</li><li>Execute a migration em <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">supabase/migrations</code>.</li><li>Defina <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">VITE_SUPABASE_URL</code> e <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">VITE_SUPABASE_ANON_KEY</code>.</li><li>Reinicie o servidor e crie a primeira conta: ela será administradora.</li></ol><p className="mt-6 rounded-xl bg-amber-50 p-4 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Use somente a chave anon/publishable no navegador. A service_role deve permanecer exclusivamente no servidor.</p></div></div>
}
