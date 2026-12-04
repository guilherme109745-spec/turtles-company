-- Teste de fumaça transacional: exercita schema, cálculo de classificação,
-- quadro de medalhas, votação (um voto por pessoa, cédula separada) e
-- inviolabilidade da urna. SEMPRE termina em ROLLBACK: nada fica salvo.
begin;

insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','smoke1@tc.local','{"full_name":"Smoke Um"}'),
 ('22222222-2222-2222-2222-222222222222','smoke2@tc.local','{"full_name":"Smoke Dois"}');

insert into public.family_members(id,full_name,nickname) values
 ('aaaaaaaa-0000-0000-0000-000000000001','Ana Smoke','Ana'),
 ('aaaaaaaa-0000-0000-0000-000000000002','Bia Smoke','Bia'),
 ('aaaaaaaa-0000-0000-0000-000000000003','Caio Smoke','Caio');

-- Campeonato: pontos 3/1/0, mata-mata fora da classificação.
insert into public.championships(id,name,sport,season_year,starts_on,ends_on,format,status,points_win,points_draw,points_loss,tiebreakers)
values ('cccccccc-0000-0000-0000-000000000001','Liga Smoke','Futebol de salão',2026,'2026-01-10','2026-01-20','league','finished',3,1,0,'{goal_difference,goals_for,alphabetical}');
insert into public.teams(id,championship_id,name,captain_member_id) values
 ('bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','Tartarugas','aaaaaaaa-0000-0000-0000-000000000001'),
 ('bbbbbbbb-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000001','Jabutis','aaaaaaaa-0000-0000-0000-000000000002');
insert into public.matches(championship_id,home_team_id,away_team_id,starts_at,home_score,away_score,status,is_knockout,stage) values
 ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','2026-01-12 18:00-03',2,1,'finished',false,null),
 ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','2026-01-15 18:00-03',0,0,'finished',false,null),
 ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','2026-01-20 18:00-03',1,1,'finished',true,'Final');
update public.matches set home_penalties=4, away_penalties=5 where is_knockout;
insert into public.match_stats(match_id,member_id,stat_key,stat_value)
select id,'aaaaaaaa-0000-0000-0000-000000000001','Gols',2 from public.matches where is_knockout;

-- Olimpíada e medalhas.
insert into public.olympiads(id,name,edition_year,starts_on,ends_on,location,rules)
values ('dddddddd-0000-0000-0000-000000000001','Olimpíada Smoke',2026,'2026-02-01','2026-02-03','Sítio da família','Regras simples');
insert into public.olympic_sports(id,olympiad_id,name) values
 ('eeeeeeee-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','Corrida de saco');
insert into public.medals(sport_id,member_id,medal) values
 ('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','gold'),
 ('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','silver'),
 ('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000003','bronze');

-- Votação aberta, elegibilidade para todos.
insert into public.elections(id,title,status,starts_at,ends_at)
values ('ffffffff-0000-0000-0000-000000000001','Mascote 2026','draft', now()-interval '1 hour', now()+interval '1 hour');
insert into public.election_candidates(election_id,candidate_number,member_id) values
 ('ffffffff-0000-0000-0000-000000000001',10,'aaaaaaaa-0000-0000-0000-000000000001'),
 ('ffffffff-0000-0000-0000-000000000001',20,'aaaaaaaa-0000-0000-0000-000000000002');
update public.elections set status='open' where id='ffffffff-0000-0000-0000-000000000001';

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);

select 'classificacao' as teste, team_name, played, wins, draws, losses, goals_for, goal_difference, points
from public.championship_standings where championship_id='cccccccc-0000-0000-0000-000000000001' order by points desc, goal_difference desc;

select 'medalhas' as teste, member_id, gold, silver, bronze
from public.olympiad_medal_board where olympiad_id='dddddddd-0000-0000-0000-000000000001' order by gold desc, silver desc, bronze desc;

select 'voto1' as teste, public.cast_vote('ffffffff-0000-0000-0000-000000000001','candidate',
  (select id from public.election_candidates where candidate_number=10))->>'ok' as ok;

reset role;
select 'recibos_sem_escolha' as teste, count(*) as recibos, (select count(*) from public.election_ballots) as cedulas
from public.election_voter_receipts;

set local role authenticated;
select 'voto_duplicado_bloqueado' as teste;
do $$ begin
  perform public.cast_vote('ffffffff-0000-0000-0000-000000000001','candidate',
    (select id from public.election_candidates where candidate_number=20));
  raise exception 'FALHA: voto duplicado foi aceito';
exception when others then
  if sqlerrm like 'FALHA%' then raise; end if;
  raise notice 'duplicidade bloqueada: %', sqlerrm;
end $$;

select 'resultado_antes_de_encerrar_bloqueado' as teste;
do $$ begin
  perform public.election_results('ffffffff-0000-0000-0000-000000000001');
  raise exception 'FALHA: resultado exposto com votação aberta';
exception when others then
  if sqlerrm like 'FALHA%' then raise; end if;
  raise notice 'resultado protegido: %', sqlerrm;
end $$;

select 'insercao_direta_de_cedula_bloqueada' as teste;
do $$ begin
  insert into public.election_ballots(election_id,vote_type) values ('ffffffff-0000-0000-0000-000000000001','blank');
  raise exception 'FALHA: cliente inseriu cédula diretamente';
exception when insufficient_privilege then raise notice 'cédula direta negada';
end $$;

reset role;

select 'membro_duplicado_bloqueado' as teste;
do $$ begin
  insert into public.family_members(full_name,nickname) values ('Ana Smoke','Outra');
  insert into public.family_members(full_name,birth_date) values ('Ana Smoke',null);
  raise exception 'FALHA: duplicidade aceita';
exception when others then
  if sqlerrm like 'FALHA%' then raise; end if;
  raise notice 'duplicidade bloqueada';
end $$;

rollback;
