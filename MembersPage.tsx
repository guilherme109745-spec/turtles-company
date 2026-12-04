import { ArchiveRestore, Cake, Link2, UserRound } from 'lucide-react'
import { ResourcePage, type FieldConfig } from '@/components/ResourcePage'
import { Avatar, BadgeStatus } from '@/components/ui'
import { useTable } from '@/hooks/useData'
import { useSignedUrl } from '@/hooks/useData'
import { date } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/Toast'
import { useInvalidate } from '@/hooks/useData'
import type { Member } from '@/components/MemberSelect'

function MemberPhoto({ member }: { member: Member }) { const { data: url } = useSignedUrl('avatars', member.photo_url); return <Avatar name={member.full_name} src={url} size={40}/> }
export function MembersPage() {
  const { profile } = useAuth(); const { toast } = useToast(); const invalidate = useInvalidate()
  const { data: profiles = [] } = useTable<any>('profiles', { order: 'full_name', ascending: true })
  const fields: FieldConfig[] = [
    { name: 'full_name', label: 'Nome completo', required: true },
    { name: 'nickname', label: 'Apelido' },
    { name: 'birth_date', label: 'Data de nascimento', type: 'date' },
    { name: 'user_id', label: 'Conta de login vinculada', type: 'select', options: profiles.map(p => ({ value: p.id, label: `${p.full_name || p.email} · ${p.email}` })), hint: 'Opcional. Permite que a pessoa participe e vote.' },
    { name: 'photo_url', label: 'Foto', type: 'image', bucket: 'avatars' },
    { name: 'interests', label: 'Interesses', type: 'tags', hint: 'Separe por vírgulas: futebol, culinária, música…' },
    { name: 'description', label: 'Descrição', type: 'textarea' },
    { name: 'notes', label: 'Observações internas', type: 'textarea' },
  ]
  return <ResourcePage<Member> title="Membros da família" description="Cadastro central de pessoas. Eventos, equipes, medalhas e indicações usam sempre estes registros." table="family_members" order="full_name" ascending
    fields={fields} searchKeys={['full_name','nickname','description']} canCreate={profile?.role === 'admin'} canEdit={profile?.role === 'admin'} canDelete={false}
    emptyTitle="Nenhum membro cadastrado" emptyDescription="Cadastre as pessoas da família para usar os demais módulos sem nomes soltos."
    extraActions={m => profile?.role === 'admin' && m.archived_at ? <button title="Restaurar membro" onClick={async () => { const { error } = await supabase.from('family_members').update({ archived_at: null }).eq('id', m.id); if (error) toast(error.message, 'error'); else { toast('Membro restaurado.'); invalidate('family_members') } }} className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800"><ArchiveRestore size={16}/></button> : null}
    columns={[
      { key: 'full_name', header: 'Pessoa', render: m => <div className="flex items-center gap-3"><MemberPhoto member={m}/><div><p className="font-semibold text-slate-800 dark:text-slate-100">{m.full_name}</p>{m.nickname && <p className="text-xs text-slate-500">“{m.nickname}”</p>}</div></div> },
      { key: 'birth_date', header: 'Nascimento', render: m => <span className="flex items-center gap-2"><Cake size={14} className="text-slate-400"/>{date(m.birth_date)}</span> },
      { key: 'interests', header: 'Interesses', render: m => <div className="flex max-w-xs flex-wrap gap-1">{(m.interests || []).slice(0,3).map(i => <span key={i} className="badge bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{i}</span>)}{!m.interests?.length && '—'}</div> },
      { key: 'user_id', header: 'Acesso', render: m => m.user_id ? <span className="flex items-center gap-1 text-emerald-600"><Link2 size={14}/>Vinculado</span> : <span className="text-slate-400">Sem login</span> },
      { key: 'archived_at', header: 'Situação', render: m => m.archived_at ? <BadgeStatus value="cancelled"/> : <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><UserRound size={12}/>Ativo</span> },
    ]} />
}
