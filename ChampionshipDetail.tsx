import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Edit3, Medal, Plus, Shield, Swords, Trash2, Trophy, UserPlus, Users } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/Toast'
import { useInvalidate, useTable } from '@/hooks/useData'
import { BadgeStatus, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Spinner, Textarea } from '@/components/ui'
import { DataTable } from '@/components/DataTable'
import { MemberSelect, type Member } from '@/components/MemberSelect'
import { date, dateTime, label } from '@/lib/utils'

const tabs = ['Classificação','Partidas','Equipes','Estatísticas','Regulamento'] as const
type Tab = typeof tabs[number]

export function ChampionshipDetail() {
  const { id = '' } = useParams(); const { profile, user } = useAuth(); const { toast } = useToast(); const invalidate = useInvalidate()
  const [tab, setTab] = useState<Tab>('Classificação')
  const { data: championships = [], isLoading } = useTable<any>('championships', { filters: { id } })
  const c = championships[0]
  const { data: assignments = [] } = useTable<any>('activity_assignments', { filters: { scope_type: 'championship', scope_id: id, user_id: user?.id || '' } })
  const canManage = profile?.role === 'admin' || assignments.length > 0
  const { data: teams = [] } = useTable<any>('teams', { select: '*, captain:family_members!captain_member_id(full_name)', filters: { championship_id: id }, order: 'name', ascending: true })
  const { data: matches = [] } = useTable<any>('matches', { select: '*, home:teams!home_team_id(name), away:teams!away_team_id(name)', filters: { championship_id: id }, order: 'starts_at', ascending: true })
  const { data: standings = [] } = useTable<any>('championship_standings', { filters: { championship_id: id }, order: 'team_name', ascending: true })
  const { data: stats = [] } = useTable<any>('match_stats', { select: '*, family_members(full_name,nickname), matches!inner(championship_id,starts_at)', filters: { 'matches.championship_id': id }, order: 'created_at' })

  const [teamModal, setTeamModal] = useState(false); const [editingTeam, setEditingTeam] = useState<any>(null); const [teamForm, setTeamForm] = useState<any>({})
  const [rosterTeam, setRosterTeam] = useState<any>(null); const [roster, setRoster] = useState<any[]>([]); const [newMember, setNewMember] = useState('')
  const [matchModal, setMatchModal] = useState(false); const [editingMatch, setEditingMatch] = useState<any>(null); const [matchForm, setMatchForm] = useState<any>({})
  const [statModal, setStatModal] = useState(false); const [statForm, setStatForm] = useState<any>({})
  const [saving, setSaving] = useState(false)

  const sortedStandings = useMemo(() => {
    const rules: string[] = c?.tiebreakers?.length ? c.tiebreakers : ['goal_difference','goals_for','alphabetical']
    return [...standings].sort((a,b) => {
      if (b.points !== a.points) return b.points - a.points
      for (const rule of rules) {
        if (rule === 'goal_difference' && b.goal_difference !== a.goal_difference) return b.goal_difference - a.goal_difference
        if (rule === 'goals_for' && b.goals_for !== a.goals_for) return b.goals_for - a.goals_for
        if (rule === 'wins' && b.wins !== a.wins) return b.wins - a.wins
        if (rule === 'alphabetical') return a.team_name.localeCompare(b.team_name)
      }
      return a.team_name.localeCompare(b.team_name)
    })
  }, [standings, c])
  const statRanking = useMemo(() => {
    const groups = new Map<string, Map<string, { name: string; value: number }>>()
    stats.forEach((s: any) => {
      const key = s.stat_key.trim().toLowerCase()
      if (!groups.has(key)) groups.set(key, new Map())
      const people = groups.get(key)!
      const old = people.get(s.member_id) || { name: s.family_members?.full_name || 'Membro', value: 0 }
      old.value += Number(s.stat_value); people.set(s.member_id, old)
    })
    return [...groups.entries()].map(([key, people]) => ({ key, label: key.charAt(0).toUpperCase()+key.slice(1), people: [...people.entries()].map(([id,v]) => ({ id, ...v })).sort((a,b) => b.value-a.value) }))
  }, [stats])

  if (isLoading) return <Spinner />
  if (!c) return <EmptyState title="Campeonato não encontrado" action={<Link to="/campeonatos" className="btn-secondary">Voltar</Link>} />

  async function saveTeam(e: React.FormEvent) { e.preventDefault(); setSaving(true); const payload = { championship_id: id, name: teamForm.name, color: teamForm.color || '#1268b3', captain_member_id: teamForm.captain_member_id || null }; const { error } = editingTeam ? await supabase.from('teams').update(payload).eq('id', editingTeam.id) : await supabase.from('teams').insert(payload); setSaving(false); if (error) return toast(error.message,'error'); toast('Equipe salva.'); setTeamModal(false); invalidate('teams','championship_standings') }
  async function deleteTeam(teamId: string) { if (!confirm('Excluir a equipe? As partidas vinculadas também serão excluídas.')) return; const { error } = await supabase.from('teams').delete().eq('id', teamId); if (error) toast(error.message,'error'); else { toast('Equipe excluída.'); invalidate('teams','matches','championship_standings') } }
  async function openRoster(team: any) { setRosterTeam(team); const { data } = await supabase.from('team_members').select('*, family_members(full_name,nickname)').eq('team_id', team.id); setRoster(data || []) }
  async function addRoster() { if (!newMember) return; const { error } = await supabase.from('team_members').insert({ team_id: rosterTeam.id, member_id: newMember }); if (error) toast(error.code === '23505' ? 'Este membro já está na equipe.' : error.message,'error'); else { setNewMember(''); openRoster(rosterTeam); invalidate('team_members') } }
  async function removeRoster(memberId: string) { await supabase.from('team_members').delete().eq('team_id', rosterTeam.id).eq('member_id', memberId); openRoster(rosterTeam); invalidate('team_members') }
  function openMatch(match?: any) { setEditingMatch(match || null); setMatchForm(match ? { ...match, starts_at: match.starts_at ? new Date(new Date(match.starts_at).getTime()-new Date(match.starts_at).getTimezoneOffset()*60000).toISOString().slice(0,16) : '' } : { status: 'scheduled', is_knockout: false }); setMatchModal(true) }
  async function saveMatch(e: React.FormEvent) { e.preventDefault(); setSaving(true); const payload = { championship_id: id, home_team_id: matchForm.home_team_id, away_team_id: matchForm.away_team_id, starts_at: matchForm.starts_at ? new Date(matchForm.starts_at).toISOString() : null, location: matchForm.location || null, round: matchForm.round || null, stage: matchForm.stage || null, is_knockout: Boolean(matchForm.is_knockout), status: matchForm.status, home_score: matchForm.home_score === '' || matchForm.home_score == null ? null : Number(matchForm.home_score), away_score: matchForm.away_score === '' || matchForm.away_score == null ? null : Number(matchForm.away_score), home_penalties: matchForm.home_penalties === '' || matchForm.home_penalties == null ? null : Number(matchForm.home_penalties), away_penalties: matchForm.away_penalties === '' || matchForm.away_penalties == null ? null : Number(matchForm.away_penalties), notes: matchForm.notes || null }; const { error } = editingMatch ? await supabase.from('matches').update(payload).eq('id', editingMatch.id) : await supabase.from('matches').insert(payload); setSaving(false); if (error) return toast(error.message,'error'); toast('Partida salva. A classificação já foi recalculada.'); setMatchModal(false); invalidate('matches','championship_standings','match_stats') }
  async function deleteMatch(matchId: string) { if (!confirm('Excluir esta partida e suas estatísticas?')) return; const { error } = await supabase.from('matches').delete().eq('id', matchId); if (error) toast(error.message,'error'); else { toast('Partida excluída.'); invalidate('matches','championship_standings') } }
  async function saveStat(e: React.FormEvent) { e.preventDefault(); setSaving(true); const { error } = await supabase.from('match_stats').insert({ match_id: statForm.match_id, member_id: statForm.member_id, stat_key: statForm.stat_key, stat_value: Number(statForm.stat_value), notes: statForm.notes || null }); setSaving(false); if (error) return toast(error.code === '23505' ? 'Esta estatística já foi registrada para este membro nesta partida. Edite o registro existente.' : error.message,'error'); toast('Estatística registrada.'); setStatModal(false); invalidate('match_stats') }

  return <div className="fade-in">
    <Link to="/campeonatos" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#1268b3]"><ArrowLeft size={16}/>Campeonatos</Link>
    <PageHeader title={c.name} description={`${c.sport} · Temporada ${c.season_year}${c.location ? ` · ${c.location}` : ''}`} action={<div className="flex items-center gap-2"><BadgeStatus value={c.status}/>{canManage && <Button variant="secondary" onClick={() => { setStatForm({ stat_value: 1 }); setStatModal(true) }}><Plus size={16}/>Estatística</Button>}</div>} />
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"><Card className="p-4"><p className="text-xs text-slate-500">Equipes</p><p className="mt-1 text-2xl font-bold">{teams.length}</p></Card><Card className="p-4"><p className="text-xs text-slate-500">Partidas</p><p className="mt-1 text-2xl font-bold">{matches.length}</p></Card><Card className="p-4"><p className="text-xs text-slate-500">Formato</p><p className="mt-1 font-semibold">{label(c.format)}</p></Card><Card className="p-4"><p className="text-xs text-slate-500">Pontuação V/E/D</p><p className="mt-1 font-semibold">{c.points_win} / {c.points_draw} / {c.points_loss}</p></Card></div>
    <div className="scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800">{tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${tab === t ? 'border-[#1268b3] text-[#1268b3]' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}>{t}</button>)}</div>

    {tab === 'Classificação' && <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">Tabela calculada</h2><p className="mt-1 text-xs text-slate-500">Somente partidas de pontos corridos finalizadas. Desempate: {({ goal_difference: 'saldo de gols', goals_for: 'gols marcados', wins: 'vitórias', alphabetical: 'ordem alfabética' } as Record<string,string>)[(c.tiebreakers || [])[0]] || 'saldo de gols'} → {({ goal_difference: 'saldo de gols', goals_for: 'gols marcados', wins: 'vitórias', alphabetical: 'ordem alfabética' } as Record<string,string>)[(c.tiebreakers || [])[1]] || 'gols marcados'} → {({ goal_difference: 'saldo de gols', goals_for: 'gols marcados', wins: 'vitórias', alphabetical: 'ordem alfabética' } as Record<string,string>)[(c.tiebreakers || [])[2]] || 'ordem alfabética'}.</p></div>
      <DataTable rows={sortedStandings} loading={false} empty={<EmptyState icon={Trophy} title="Nenhuma equipe ou resultado" description="Cadastre equipes e finalize partidas para formar a classificação."/>} columns={[
        { key: 'position', header: '#', render: r => <strong>{sortedStandings.indexOf(r)+1}</strong> }, { key: 'team_name', header: 'Equipe', render: r => <span className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: r.color }}/>{r.team_name}</span> },
        { key: 'points', header: 'P', render: r => <strong className="text-[#1268b3]">{r.points}</strong> }, { key: 'played', header: 'J' }, { key: 'wins', header: 'V' }, { key: 'draws', header: 'E' }, { key: 'losses', header: 'D' }, { key: 'goals_for', header: 'GP' }, { key: 'goals_against', header: 'GC' }, { key: 'goal_difference', header: 'SG', render: r => r.goal_difference > 0 ? `+${r.goal_difference}` : r.goal_difference },
      ]} /></Card>}

    {tab === 'Partidas' && <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800"><div><h2 className="font-bold">Partidas</h2><p className="text-xs text-slate-500">Em mata-mata, informe os pênaltis quando o placar terminar empatado.</p></div>{canManage && <Button onClick={() => openMatch()} disabled={teams.length < 2}><Plus size={16}/>Partida</Button>}</div>
      <DataTable rows={matches} empty={<EmptyState icon={Swords} title="Nenhuma partida cadastrada" description={teams.length < 2 ? 'Cadastre pelo menos duas equipes.' : 'Registre a primeira partida do campeonato.'}/>} columns={[
        { key: 'starts_at', header: 'Data', render: m => m.starts_at ? dateTime(m.starts_at) : 'A definir' },
        { key: 'stage', header: 'Fase / rodada', render: m => <div><p>{m.stage || m.round || (m.is_knockout ? 'Mata-mata' : 'Pontos corridos')}</p>{m.is_knockout && <span className="badge bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">Mata-mata</span>}</div> },
        { key: 'game', header: 'Confronto', render: m => <div className="flex items-center gap-2 font-semibold"><span>{m.home?.name}</span><span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">{m.status === 'finished' ? `${m.home_score} × ${m.away_score}` : '×'}</span><span>{m.away?.name}</span></div> },
        { key: 'penalties', header: 'Pênaltis', render: m => m.home_penalties != null ? `${m.home_penalties} × ${m.away_penalties}` : '—' },
        { key: 'status', header: 'Situação', render: m => <BadgeStatus value={m.status}/> },
        ...(canManage ? [{ key: 'actions', header: '', render: (m: any) => <div className="flex justify-end gap-1"><button onClick={() => openMatch(m)} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><Edit3 size={15}/></button><button onClick={() => deleteMatch(m.id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"><Trash2 size={15}/></button></div> }] : []),
      ]} /></Card>}

    {tab === 'Equipes' && <div><div className="mb-4 flex justify-end">{canManage && <Button onClick={() => { setEditingTeam(null); setTeamForm({ color: '#1268b3' }); setTeamModal(true) }}><Plus size={16}/>Nova equipe</Button>}</div>{teams.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{teams.map(t => <Card key={t.id} className="p-5"><div className="flex items-start justify-between"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: t.color }}><Shield size={21}/></span><div><h3 className="font-bold">{t.name}</h3><p className="text-xs text-slate-500">Capitão: {t.captain?.full_name || 'Não definido'}</p></div></div>{canManage && <div className="flex"><button onClick={() => { setEditingTeam(t); setTeamForm(t); setTeamModal(true) }} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><Edit3 size={15}/></button><button onClick={() => deleteTeam(t.id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"><Trash2 size={15}/></button></div>}</div><Button variant="secondary" className="mt-5 w-full" onClick={() => openRoster(t)}><Users size={16}/>Integrantes</Button></Card>)}</div> : <Card><EmptyState icon={Shield} title="Nenhuma equipe cadastrada" action={canManage && <Button onClick={() => { setEditingTeam(null); setTeamForm({ color: '#1268b3' }); setTeamModal(true) }}><Plus size={16}/>Criar equipe</Button>}/></Card>}</div>}

    {tab === 'Estatísticas' && <div>{statRanking.length ? <div className="grid gap-5 lg:grid-cols-2">{statRanking.map(g => <Card key={g.key} className="overflow-hidden"><div className="border-b border-slate-200 p-5 dark:border-slate-800"><h3 className="font-bold">{g.label}</h3><p className="text-xs text-slate-500">Soma das estatísticas registradas nas partidas</p></div><div className="divide-y divide-slate-100 dark:divide-slate-800">{g.people.slice(0,10).map((p,i) => <div key={p.id} className="flex items-center gap-3 p-4"><span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i===0?'bg-amber-100 text-amber-700':'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>{i+1}</span><span className="flex-1 font-medium">{p.name}</span><strong>{p.value}</strong></div>)}</div></Card>)}</div> : <Card><EmptyState icon={Medal} title="Nenhuma estatística registrada" description="Registre gols, assistências, pontos ou qualquer estatística livre por membro e partida." action={canManage && <Button onClick={() => { setStatForm({ stat_value: 1 }); setStatModal(true) }}><Plus size={16}/>Registrar estatística</Button>}/></Card>}</div>}

    {tab === 'Regulamento' && <Card className="p-6">{c.rules ? <div className="whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">{c.rules}</div> : <EmptyState title="Regulamento não cadastrado" description="Edite o campeonato para adicionar o regulamento."/>}<div className="mt-6 grid gap-4 border-t border-slate-200 pt-5 text-sm dark:border-slate-800 sm:grid-cols-2"><p><span className="text-slate-500">Período:</span> {date(c.starts_on)} – {date(c.ends_on)}</p><p><span className="text-slate-500">Formato:</span> {label(c.format)}</p></div></Card>}

    <Modal open={teamModal} onClose={() => setTeamModal(false)} title={editingTeam ? 'Editar equipe' : 'Nova equipe'}><form onSubmit={saveTeam} className="space-y-4"><Field label="Nome" required><Input value={teamForm.name || ''} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} required/></Field><Field label="Capitão"><MemberSelect value={teamForm.captain_member_id} onChange={id => setTeamForm({ ...teamForm, captain_member_id: id })}/></Field><Field label="Cor"><Input type="color" value={teamForm.color || '#1268b3'} onChange={e => setTeamForm({ ...teamForm, color: e.target.value })} className="h-12"/></Field><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setTeamModal(false)}>Cancelar</Button><Button loading={saving}>Salvar</Button></div></form></Modal>

    <Modal open={Boolean(rosterTeam)} onClose={() => setRosterTeam(null)} title={`Integrantes · ${rosterTeam?.name || ''}`}><div className="space-y-4">{canManage && <div className="flex gap-2"><div className="flex-1"><MemberSelect value={newMember} onChange={setNewMember}/></div><Button type="button" onClick={addRoster} disabled={!newMember}><UserPlus size={16}/>Adicionar</Button></div>}{roster.length ? <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">{roster.map(r => <div key={r.member_id} className="flex items-center justify-between p-3"><div><p className="text-sm font-semibold">{r.family_members?.full_name}</p>{r.family_members?.nickname && <p className="text-xs text-slate-500">{r.family_members.nickname}</p>}</div>{canManage && <button onClick={() => removeRoster(r.member_id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"><Trash2 size={15}/></button>}</div>)}</div> : <EmptyState icon={Users} title="Nenhum integrante" description="Selecione pessoas do cadastro central de membros."/>}</div></Modal>

    <Modal open={matchModal} onClose={() => setMatchModal(false)} title={editingMatch ? 'Editar partida' : 'Nova partida'} size="lg"><form onSubmit={saveMatch} className="grid gap-4 sm:grid-cols-2">
      <Field label="Mandante" required><Select value={matchForm.home_team_id || ''} onChange={e => setMatchForm({ ...matchForm, home_team_id: e.target.value })} required><option value="">Selecione</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
      <Field label="Visitante" required><Select value={matchForm.away_team_id || ''} onChange={e => setMatchForm({ ...matchForm, away_team_id: e.target.value })} required><option value="">Selecione</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
      <Field label="Data e hora"><Input type="datetime-local" value={matchForm.starts_at || ''} onChange={e => setMatchForm({ ...matchForm, starts_at: e.target.value })}/></Field>
      <Field label="Local"><Input value={matchForm.location || ''} onChange={e => setMatchForm({ ...matchForm, location: e.target.value })}/></Field>
      <Field label="Rodada"><Input value={matchForm.round || ''} onChange={e => setMatchForm({ ...matchForm, round: e.target.value })} placeholder="Ex.: 3ª rodada"/></Field>
      <Field label="Fase" hint="Ex.: Semifinal, Final, Quartas de final."><Input value={matchForm.stage || ''} onChange={e => setMatchForm({ ...matchForm, stage: e.target.value })}/></Field>
      <Field label="Situação"><Select value={matchForm.status || 'scheduled'} onChange={e => setMatchForm({ ...matchForm, status: e.target.value })}>{['scheduled','finished','cancelled'].map(s => <option key={s} value={s}>{label(s)}</option>)}</Select></Field>
      <label className="flex items-center gap-3 self-end rounded-xl border border-slate-200 p-3 dark:border-slate-700"><input type="checkbox" checked={Boolean(matchForm.is_knockout)} onChange={e => setMatchForm({ ...matchForm, is_knockout: e.target.checked })} className="h-4 w-4 accent-[#1268b3]"/><span className="text-sm">Partida de mata-mata (fora dos pontos corridos)</span></label>
      <Field label="Gols do mandante"><Input type="number" min={0} value={matchForm.home_score ?? ''} onChange={e => setMatchForm({ ...matchForm, home_score: e.target.value })}/></Field>
      <Field label="Gols do visitante"><Input type="number" min={0} value={matchForm.away_score ?? ''} onChange={e => setMatchForm({ ...matchForm, away_score: e.target.value })}/></Field>
      {matchForm.is_knockout && <><Field label="Pênaltis do mandante"><Input type="number" min={0} value={matchForm.home_penalties ?? ''} onChange={e => setMatchForm({ ...matchForm, home_penalties: e.target.value })}/></Field><Field label="Pênaltis do visitante"><Input type="number" min={0} value={matchForm.away_penalties ?? ''} onChange={e => setMatchForm({ ...matchForm, away_penalties: e.target.value })}/></Field></>}
      <div className="sm:col-span-2"><Field label="Observações"><Textarea value={matchForm.notes || ''} onChange={e => setMatchForm({ ...matchForm, notes: e.target.value })}/></Field></div>
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => setMatchModal(false)}>Cancelar</Button><Button loading={saving}>Salvar partida</Button></div>
    </form></Modal>

    <Modal open={statModal} onClose={() => setStatModal(false)} title="Registrar estatística individual"><form onSubmit={saveStat} className="space-y-4"><Field label="Partida" required><Select value={statForm.match_id || ''} onChange={e => setStatForm({ ...statForm, match_id: e.target.value })} required><option value="">Selecione</option>{matches.map(m => <option key={m.id} value={m.id}>{m.home?.name} × {m.away?.name} {m.starts_at ? `· ${date(m.starts_at)}` : ''}</option>)}</Select></Field><Field label="Membro" required><MemberSelect value={statForm.member_id} onChange={id => setStatForm({ ...statForm, member_id: id })} allowEmpty={false}/></Field><Field label="Estatística" required hint="Ex.: gols, assistências, pontos, rebotes, aces…"><Input value={statForm.stat_key || ''} onChange={e => setStatForm({ ...statForm, stat_key: e.target.value })} required/></Field><Field label="Valor" required><Input type="number" step="0.01" value={statForm.stat_value ?? ''} onChange={e => setStatForm({ ...statForm, stat_value: e.target.value })} required/></Field><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setStatModal(false)}>Cancelar</Button><Button loading={saving}>Registrar</Button></div></form></Modal>
  </div>
}
