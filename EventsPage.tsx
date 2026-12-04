import { Link } from 'react-router-dom'
import { Check, Settings, UserPlus } from 'lucide-react'
import { ResourcePage, type FieldConfig } from '@/components/ResourcePage'
import { BadgeStatus } from '@/components/ui'
import { useTable } from '@/hooks/useData'
import { dateTime, label } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/components/Toast'
import { useInvalidate } from '@/hooks/useData'

function ParticipationButton({ eventId }: { eventId: string }) {
  const { user } = useAuth(); const { toast } = useToast(); const invalidate = useInvalidate()
  const { data: members = [] } = useTable<any>('family_members', { filters: { user_id: user?.id || '' } })
  const member = members[0]
  const { data: participations = [] } = useTable<any>('event_participants', { filters: { event_id: eventId, member_id: member?.id || '' }, enabled: Boolean(member) })
  const going = participations.length > 0
  async function toggle() { if (!member) return toast('Sua conta ainda não está vinculada a um membro da família. Peça a um administrador.', 'error'); if (going) await supabase.from('event_participants').delete().eq('event_id', eventId).eq('member_id', member.id); else { const { error } = await supabase.from('event_participants').insert({ event_id: eventId, member_id: member.id, response: 'going' }); if (error) return toast(error.message, 'error') } toast(going ? 'Participação cancelada.' : 'Presença confirmada!'); invalidate('event_participants') }
  return <button title={going ? 'Cancelar participação' : 'Confirmar presença'} onClick={toggle} className={`rounded-lg p-2 ${going ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-500 hover:bg-sky-50 hover:text-[#1268b3]'} dark:hover:bg-slate-800`}>{going ? <Check size={16}/> : <UserPlus size={16}/>}</button>
}

export function EventsPage() {
  const { profile } = useAuth()
  const { data: categories = [] } = useTable<any>('event_categories', { order: 'sort_order', ascending: true })
  const fields: FieldConfig[] = [
    { name: 'title', label: 'Título', required: true },
    { name: 'category_id', label: 'Categoria', type: 'select', options: categories.filter(c => c.active).map(c => ({ value: c.id, label: c.name })) },
    { name: 'starts_at', label: 'Início', type: 'datetime-local', required: true },
    { name: 'ends_at', label: 'Término', type: 'datetime-local' },
    { name: 'location', label: 'Local' },
    { name: 'status', label: 'Situação', type: 'select', options: ['scheduled','finished','cancelled'].map(v => ({ value: v, label: label(v) })) },
    { name: 'all_day', label: 'Dia inteiro', type: 'checkbox', placeholder: 'Este evento dura o dia todo' },
    { name: 'description', label: 'Descrição', type: 'textarea' },
  ]
  return <ResourcePage<any> title="Eventos" description="Compromissos, encontros e comemorações. Tudo o que for cadastrado aparece automaticamente no calendário." table="events" select="*, event_categories(name,color)" order="starts_at" ascending
    fields={fields} defaults={{ status: 'scheduled' }} searchKeys={['title','location','description']} canCreate={profile?.role === 'admin'} canEdit={profile?.role !== 'family'} canDelete={profile?.role === 'admin'}
    emptyTitle="Nenhum evento cadastrado" emptyDescription="Crie o primeiro compromisso da família."
    extraActions={e => <>{profile?.role === 'family' && <ParticipationButton eventId={e.id}/>}{profile?.role === 'admin' && <Link to="/admin/configuracoes" title="Editar categorias" className="rounded-lg p-2 text-slate-500 hover:bg-sky-50 hover:text-[#1268b3] dark:hover:bg-slate-800"><Settings size={16}/></Link>}</>}
    columns={[
      { key: 'title', header: 'Evento', render: e => <div><p className="font-semibold">{e.title}</p>{e.location && <p className="text-xs text-slate-500">{e.location}</p>}</div> },
      { key: 'category', header: 'Categoria', render: e => e.event_categories ? <span className="badge" style={{ backgroundColor: `${e.event_categories.color}18`, color: e.event_categories.color }}>{e.event_categories.name}</span> : '—' },
      { key: 'starts_at', header: 'Data e hora', render: e => dateTime(e.starts_at) },
      { key: 'status', header: 'Situação', render: e => <BadgeStatus value={e.status}/> },
    ]} />
}
