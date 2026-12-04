import { useMemo, useState } from 'react'
import { Award, ChartNoAxesCombined, Crown, History, Medal, Trophy } from 'lucide-react'
import { useTable } from '@/hooks/useData'
import { Avatar, Card, EmptyState, PageHeader } from '@/components/ui'
import { DataTable } from '@/components/DataTable'

const tabs = ['Estatísticas','Quadro de medalhas','Mais títulos','Linha do tempo','Sala de troféus']
export function RankingsPage() {
  const [tab, setTab] = useState(tabs[0])
  const { data: stats = [] } = useTable<any>('match_stats', { select: '*, family_members(full_name,nickname,photo_url)', order: 'created_at' })
  const { data: medals = [] } = useTable<any>('overall_medal_board', { order: 'gold' })
  const { data: trophies = [] } = useTable<any>('member_trophies', { order: 'titles' })
  const { data: champions = [] } = useTable<any>('championship_champions', { order: 'season_year' })
  const { data: olympiads = [] } = useTable<any>('olympiads', { filters: { status: 'finished' }, order: 'edition_year' })
  const { data: olympicBoard = [] } = useTable<any>('olympiad_medal_board', { order: 'gold' })
  const statGroups = useMemo(() => {
    const groups = new Map<string, Map<string, any>>()
    stats.forEach(s => { const key = s.stat_key.trim().toLowerCase(); if (!groups.has(key)) groups.set(key,new Map()); const g = groups.get(key)!; const old = g.get(s.member_id) || { member_id: s.member_id, name: s.family_members?.full_name, nickname: s.family_members?.nickname, value: 0, entries: 0 }; old.value += Number(s.stat_value); old.entries++; g.set(s.member_id,old) })
    return [...groups.entries()].map(([key,g]) => ({ key, label: key.charAt(0).toUpperCase()+key.slice(1), rows: [...g.values()].sort((a,b)=>b.value-a.value) }))
  }, [stats])
  const medalBoard = [...medals].sort((a,b)=>b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze||a.full_name.localeCompare(b.full_name))
  const titleBoard = [...trophies].sort((a,b)=>b.titles-a.titles||b.gold_medals-a.gold_medals||a.full_name.localeCompare(b.full_name))
  const trophyRoom = [...trophies].filter(t=>t.titles>0||t.gold_medals>0).sort((a,b)=>(b.titles+b.gold_medals)-(a.titles+a.gold_medals))
  const years = [...new Set([...champions.map(c=>c.season_year),...olympiads.map(o=>o.edition_year)])].sort((a,b)=>Number(b)-Number(a))
  return <div className="fade-in"><PageHeader title="Rankings, histórico e troféus" description="Tudo é derivado de partidas, estatísticas, medalhas e equipes. Não há rankings digitados manualmente."/>
    <div className="scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800">{tabs.map(t=><button key={t} onClick={()=>setTab(t)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold ${tab===t?'border-[#1268b3] text-[#1268b3]':'border-transparent text-slate-500'}`}>{t}</button>)}</div>
    {tab==='Estatísticas' && (statGroups.length ? <div className="grid gap-5 lg:grid-cols-2">{statGroups.map(g=><Card key={g.key} className="overflow-hidden"><div className="border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">{g.label}</h2><p className="text-xs text-slate-500">Acumulado em todas as partidas</p></div><div className="divide-y divide-slate-100 dark:divide-slate-800">{g.rows.slice(0,10).map((r,i)=><div key={r.member_id} className="flex items-center gap-3 p-4"><span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i===0?'bg-amber-100 text-amber-700':i===1?'bg-slate-200 text-slate-600':i===2?'bg-orange-100 text-orange-700':'bg-slate-50 text-slate-500 dark:bg-slate-800'}`}>{i+1}</span><div className="min-w-0 flex-1"><p className="truncate font-semibold">{r.name}</p>{r.nickname&&<p className="text-xs text-slate-500">{r.nickname}</p>}</div><strong className="text-lg text-[#1268b3]">{r.value}</strong></div>)}</div></Card>)}</div> : <Card><EmptyState icon={ChartNoAxesCombined} title="Nenhuma estatística registrada" description="Os rankings serão calculados quando estatísticas forem lançadas nas partidas."/></Card>)}
    {tab==='Quadro de medalhas' && <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">Quadro geral de medalhas</h2><p className="text-xs text-slate-500">Todas as edições olímpicas · ouro, prata e bronze como desempate.</p></div><DataTable rows={medalBoard} empty={<EmptyState icon={Medal} title="Nenhuma medalha registrada"/>} columns={[{key:'pos',header:'#',render:r=><strong>{medalBoard.indexOf(r)+1}</strong>},{key:'full_name',header:'Membro',render:r=><div className="flex items-center gap-3"><Avatar name={r.full_name} size={34}/><span className="font-semibold">{r.full_name}</span></div>},{key:'gold',header:'🥇 Ouro',render:r=><strong>{r.gold}</strong>},{key:'silver',header:'🥈 Prata'},{key:'bronze',header:'🥉 Bronze'},{key:'total',header:'Total'}]}/></Card>}
    {tab==='Mais títulos' && <Card className="overflow-hidden"><div className="border-b border-slate-200 p-5 dark:border-slate-800"><h2 className="font-bold">Maiores vencedores</h2><p className="text-xs text-slate-500">Títulos de campeonatos encerrados, atribuídos aos integrantes da equipe campeã.</p></div><DataTable rows={titleBoard.filter(t=>t.titles>0)} empty={<EmptyState icon={Trophy} title="Nenhum título definido" description="Encerre um campeonato com partidas para que o campeão seja calculado."/>} columns={[{key:'pos',header:'#',render:r=><strong>{titleBoard.indexOf(r)+1}</strong>},{key:'full_name',header:'Membro',render:r=><span className="font-semibold">{r.full_name}</span>},{key:'titles',header:'Títulos',render:r=><strong className="text-[#1268b3]">{r.titles}</strong>},{key:'gold_medals',header:'Ouros olímpicos'}]}/></Card>}
    {tab==='Linha do tempo' && (years.length ? <div className="mx-auto max-w-4xl">{years.map(year=><div key={year} className="relative border-l-2 border-sky-200 pb-8 pl-8 dark:border-sky-900"><span className="absolute -left-[11px] top-0 h-5 w-5 rounded-full border-4 border-white bg-[#1268b3] dark:border-slate-950"/><h2 className="mb-4 text-2xl font-bold text-[#1268b3]">{year}</h2><div className="space-y-4">
      {champions.filter(c=>c.season_year===year).map(c=><Card key={c.championship_id} className="p-5"><div className="flex gap-4"><span className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950"><Trophy size={22}/></span><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Campeonato · {c.sport}</p><h3 className="mt-1 font-bold">{c.name}</h3><p className="mt-2 flex items-center gap-2 text-sm"><Crown size={16} className="text-amber-500"/>Campeão: <strong>{c.team_name || 'Não definido'}</strong></p></div></div></Card>)}
      {olympiads.filter(o => o.edition_year === year).map(o => {
        const top = olympicBoard.filter(m => m.olympiad_id === o.id).sort((a,b) => b.gold-a.gold || b.silver-a.silver || b.bronze-a.bronze).slice(0,3)
        return <Card key={o.id} className="p-5">
          <div className="flex gap-4">
            <span className="rounded-xl bg-sky-50 p-3 text-[#1268b3] dark:bg-sky-950"><Medal size={22}/></span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Olimpíada da família</p>
              <h3 className="mt-1 font-bold">{o.name}</h3>
              {top.length ? <div className="mt-3 flex flex-wrap gap-2">{top.map((m,i) => <span key={m.member_id} className="badge bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{['🥇','🥈','🥉'][i]} {m.full_name} · {m.gold+m.silver+m.bronze} medalhas</span>)}</div> : <p className="mt-2 text-sm text-slate-500">Nenhuma medalha registrada.</p>}
            </div>
          </div>
        </Card>
      })}
    </div></div>)}</div> : <Card><EmptyState icon={History} title="Nenhum histórico ainda" description="Campeonatos e olimpíadas encerrados aparecerão aqui com seus vencedores."/></Card>)}
    {tab==='Sala de troféus' && (trophyRoom.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{trophyRoom.map((t,i)=><Card key={t.member_id} className="relative overflow-hidden p-6"><div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-amber-100/60 dark:bg-amber-900/10"/><div className="relative flex items-center gap-4"><Avatar name={t.full_name} size={56}/><div><h3 className="font-bold">{t.full_name}</h3>{t.nickname&&<p className="text-sm text-slate-500">“{t.nickname}”</p>}{i===0&&<span className="badge mt-1 bg-amber-100 text-amber-700"><Crown size={12}/>Destaque</span>}</div></div><div className="relative mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800"><Trophy className="mx-auto text-amber-500" size={23}/><p className="mt-2 text-2xl font-bold">{t.titles}</p><p className="text-xs text-slate-500">títulos</p></div><div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800"><Medal className="mx-auto text-yellow-500" size={23}/><p className="mt-2 text-2xl font-bold">{t.gold_medals}</p><p className="text-xs text-slate-500">ouros</p></div></div></Card>)}</div> : <Card><EmptyState icon={Award} title="A sala de troféus está vazia" description="Ela será preenchida automaticamente com títulos e medalhas de ouro."/></Card>)}
  </div>
}
