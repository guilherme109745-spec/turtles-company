-- Mantém o cálculo de títulos alinhado aos desempates configurados no campeonato.
create or replace view public.championship_champions with (security_invoker = true) as
select c.id as championship_id, c.name, c.sport, c.season_year, c.format,
  case when c.format='knockout' then ko.winner_team_id
       else coalesce(ko.winner_team_id, league.team_id) end as team_id,
  t.name as team_name
from public.championships c
left join lateral (
  select mr.winner_team_id from public.match_results mr
  where mr.championship_id=c.id and mr.is_knockout
    and lower(coalesce(mr.stage,'')) in ('final','grande final','finalíssima')
    and mr.winner_team_id is not null
  order by mr.starts_at desc nulls last, mr.created_at desc limit 1
) ko on true
left join lateral (
  select s.team_id from public.championship_standings s
  where s.championship_id=c.id
  order by s.points desc,
    case when c.tiebreakers[1]='goal_difference' then s.goal_difference end desc nulls last,
    case when c.tiebreakers[1]='goals_for' then s.goals_for end desc nulls last,
    case when c.tiebreakers[1]='wins' then s.wins end desc nulls last,
    case when c.tiebreakers[1]='alphabetical' then s.team_name end asc nulls last,
    case when c.tiebreakers[2]='goal_difference' then s.goal_difference end desc nulls last,
    case when c.tiebreakers[2]='goals_for' then s.goals_for end desc nulls last,
    case when c.tiebreakers[2]='wins' then s.wins end desc nulls last,
    case when c.tiebreakers[2]='alphabetical' then s.team_name end asc nulls last,
    case when c.tiebreakers[3]='goal_difference' then s.goal_difference end desc nulls last,
    case when c.tiebreakers[3]='goals_for' then s.goals_for end desc nulls last,
    case when c.tiebreakers[3]='wins' then s.wins end desc nulls last,
    case when c.tiebreakers[3]='alphabetical' then s.team_name end asc nulls last,
    s.goal_difference desc, s.goals_for desc, s.team_name asc
  limit 1
) league on true
left join public.teams t on t.id=(case when c.format='knockout' then ko.winner_team_id else coalesce(ko.winner_team_id, league.team_id) end)
where c.status='finished';
