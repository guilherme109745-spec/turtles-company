import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { ResourcePage, type FieldConfig } from '@/components/ResourcePage'
import { BadgeStatus } from '@/components/ui'
import { date, label } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'

export function OlympicsPage() {
  const navigate = useNavigate(); const { profile } = useAuth()
  const fields: FieldConfig[] = [
    { name: 'name', label: 'Nome da edição', required: true }, { name: 'edition_year', label: 'Ano', type: 'number', required: true, min: 2000 },
    { name: 'starts_on', label: 'Início', type: 'date' }, { name: 'ends_on', label: 'Término', type: 'date' },
    { name: 'location', label: 'Local' }, { name: 'status', label: 'Situação', type: 'select', options: ['planned','ongoing','finished','cancelled'].map(v => ({ value: v, label: label(v) })) },
    { name: 'description', label: 'Descrição', type: 'textarea' }, { name: 'rules', label: 'Regulamento', type: 'textarea' },
  ]
  return <ResourcePage<any> title="Olimpíadas da família" description="Edições, modalidades, participantes e medalhas — com quadro de medalhas calculado automaticamente." table="olympiads" order="edition_year"
    fields={fields} defaults={{ edition_year: new Date().getFullYear(), status: 'planned' }} searchKeys={['name','location']} canCreate={profile?.role === 'admin'} canEdit={profile?.role !== 'family'} canDelete={profile?.role === 'admin'}
    rowClick={o => navigate(`/olimpiadas/${o.id}`)} emptyTitle="Nenhuma olimpíada cadastrada" emptyDescription="Crie uma edição e cadastre as modalidades."
    extraActions={o => <button onClick={() => navigate(`/olimpiadas/${o.id}`)} className="rounded-lg p-2 text-slate-500 hover:bg-sky-50 hover:text-[#1268b3] dark:hover:bg-slate-800"><ArrowRight size={16}/></button>}
    columns={[
      { key: 'name', header: 'Edição', render: o => <div><p className="font-semibold">{o.name}</p><p className="text-xs text-slate-500">{o.edition_year}</p></div> },
      { key: 'period', header: 'Período', render: o => `${date(o.starts_on)} – ${date(o.ends_on)}` },
      { key: 'location', header: 'Local', render: o => o.location ? <span className="flex items-center gap-1"><MapPin size={13}/>{o.location}</span> : '—' },
      { key: 'status', header: 'Situação', render: o => <BadgeStatus value={o.status}/> },
    ]} />
}
