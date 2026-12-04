import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { ResourcePage, type FieldConfig } from '@/components/ResourcePage'
import { BadgeStatus } from '@/components/ui'
import { date, label } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'

export function ChampionshipsPage() {
  const navigate = useNavigate(); const { profile } = useAuth()
  const fields: FieldConfig[] = [
    { name: 'name', label: 'Nome do campeonato', required: true },
    { name: 'sport', label: 'Modalidade', required: true },
    { name: 'season_year', label: 'Temporada / ano', type: 'number', required: true, min: 2000 },
    { name: 'format', label: 'Formato', type: 'select', options: ['league','knockout','groups','mixed'].map(v => ({ value: v, label: label(v) })) },
    { name: 'starts_on', label: 'Data de início', type: 'date' },
    { name: 'ends_on', label: 'Data de término', type: 'date' },
    { name: 'location', label: 'Local' },
    { name: 'status', label: 'Situação', type: 'select', options: ['planned','ongoing','finished','cancelled'].map(v => ({ value: v, label: label(v) })) },
    { name: 'points_win', label: 'Pontos por vitória', type: 'number', step: '0.01' },
    { name: 'points_draw', label: 'Pontos por empate', type: 'number', step: '0.01' },
    { name: 'points_loss', label: 'Pontos por derrota', type: 'number', step: '0.01' },
    { name: 'tiebreakers', label: 'Desempates, em ordem', type: 'tags', hint: 'Use: goal_difference, goals_for, alphabetical. A pontuação vem primeiro.' },
    { name: 'rules', label: 'Regulamento', type: 'textarea' },
  ]
  return <ResourcePage<any> title="Campeonatos" description="Equipes, partidas, mata-mata e estatísticas. A classificação é sempre calculada dos resultados." table="championships" order="season_year"
    fields={fields} defaults={{ season_year: new Date().getFullYear(), format: 'league', status: 'planned', points_win: 3, points_draw: 1, points_loss: 0, tiebreakers: 'goal_difference, goals_for, alphabetical' }}
    searchKeys={['name','sport','location']} canCreate={profile?.role === 'admin'} canEdit={profile?.role !== 'family'} canDelete={profile?.role === 'admin'}
    rowClick={c => navigate(`/campeonatos/${c.id}`)} emptyTitle="Nenhum campeonato cadastrado" emptyDescription="Crie um campeonato para montar equipes e registrar partidas."
    extraActions={c => <button title="Abrir" onClick={() => navigate(`/campeonatos/${c.id}`)} className="rounded-lg p-2 text-slate-500 hover:bg-sky-50 hover:text-[#1268b3] dark:hover:bg-slate-800"><ArrowRight size={16}/></button>}
    columns={[
      { key: 'name', header: 'Campeonato', render: c => <div><p className="font-semibold">{c.name}</p><p className="text-xs text-slate-500">{c.sport} · {c.season_year}</p></div> },
      { key: 'format', header: 'Formato', render: c => label(c.format) },
      { key: 'dates', header: 'Período', render: c => <span>{date(c.starts_on)}{c.ends_on ? ` – ${date(c.ends_on)}` : ''}</span> },
      { key: 'location', header: 'Local', render: c => c.location ? <span className="flex items-center gap-1"><MapPin size={13}/>{c.location}</span> : '—' },
      { key: 'status', header: 'Situação', render: c => <BadgeStatus value={c.status}/> },
    ]} />
}
