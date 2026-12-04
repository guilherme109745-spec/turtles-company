-- Turtle's Company — schema inicial
-- Execute pelo SQL Editor do Supabase ou `supabase db push`.
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'family' check (role in ('admin','family','activity_manager')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin(p_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.profiles where id = p_user and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(7241901);
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email,''), '@', 1)),
    case when not exists (select 1 from public.profiles) then 'admin' else 'family' end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Somente administradores podem alterar papéis.';
  end if;
  return new;
end $$;
create trigger protect_profile_role before update on public.profiles
  for each row execute function public.protect_profile_role();
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) >= 2),
  nickname text,
  photo_url text,
  birth_date date,
  description text,
  interests text[] not null default '{}',
  notes text,
  user_id uuid unique references public.profiles(id) on delete set null,
  archived_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index family_members_no_duplicates
  on public.family_members (lower(btrim(full_name)), coalesce(birth_date, date '0001-01-01'))
  where archived_at is null;
create trigger family_members_updated before update on public.family_members
  for each row execute function public.set_updated_at();

create table public.activity_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scope_type text not null check (scope_type in ('event','championship','olympiad','project')),
  scope_id uuid not null,
  created_at timestamptz not null default now(),
  unique(user_id, scope_type, scope_id)
);
create or replace function public.can_manage_scope(p_scope_type text, p_scope_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_admin() or exists(
    select 1 from public.activity_assignments
    where user_id = auth.uid() and scope_type = p_scope_type and scope_id = p_scope_id
  );
$$;

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings(key, value) values
  ('family_name', '"Turtle''s Company"'),
  ('ceremony_name', '"Cerimônia Anual da Família"'),
  ('standings_tiebreakers', '["points","goal_difference","goals_for","alphabetical"]')
  on conflict (key) do nothing;

create table public.event_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default '#1268b3',
  icon text not null default 'calendar',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
insert into public.event_categories(name, color, icon, sort_order) values
  ('Encontro familiar', '#1268b3', 'users', 1),
  ('Esporte', '#0f9f78', 'trophy', 2),
  ('Comemoração', '#d48616', 'party-popper', 3),
  ('Projeto', '#7557c8', 'folder-kanban', 4),
  ('Outro', '#64748b', 'calendar', 5);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category_id uuid references public.event_categories(id) on delete set null,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled','finished')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create trigger events_updated before update on public.events
  for each row execute function public.set_updated_at();

create table public.event_participants (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  response text not null default 'going' check (response in ('going','maybe','declined')),
  created_at timestamptz not null default now(),
  primary key(event_id, member_id)
);

create table public.championships (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sport text not null,
  season_year int not null default extract(year from now())::int,
  starts_on date,
  ends_on date,
  location text,
  format text not null default 'league' check (format in ('league','knockout','groups','mixed')),
  rules text,
  status text not null default 'planned' check (status in ('planned','ongoing','finished','cancelled')),
  points_win numeric(8,2) not null default 3,
  points_draw numeric(8,2) not null default 1,
  points_loss numeric(8,2) not null default 0,
  tiebreakers text[] not null default array['goal_difference','goals_for','alphabetical'],
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create trigger championships_updated before update on public.championships
  for each row execute function public.set_updated_at();

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references public.championships(id) on delete cascade,
  name text not null,
  color text not null default '#1268b3',
  captain_member_id uuid references public.family_members(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(championship_id, name)
);
create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  jersey_number int,
  created_at timestamptz not null default now(),
  primary key(team_id, member_id)
);
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  championship_id uuid not null references public.championships(id) on delete cascade,
  home_team_id uuid not null references public.teams(id) on delete cascade,
  away_team_id uuid not null references public.teams(id) on delete cascade,
  starts_at timestamptz,
  location text,
  round text,
  stage text,
  is_knockout boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled','finished','cancelled')),
  home_score int check (home_score is null or home_score >= 0),
  away_score int check (away_score is null or away_score >= 0),
  home_penalties int check (home_penalties is null or home_penalties >= 0),
  away_penalties int check (away_penalties is null or away_penalties >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  check (not is_knockout or (home_penalties is null and away_penalties is null) or (home_penalties is not null and away_penalties is not null))
);
create trigger matches_updated before update on public.matches
  for each row execute function public.set_updated_at();

create table public.match_stats (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  stat_key text not null check (length(btrim(stat_key)) > 0),
  stat_value numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  unique(match_id, member_id, stat_key)
);

create or replace view public.match_results with (security_invoker = true) as
select m.*,
  case
    when m.status = 'finished' and m.home_score is not null and m.away_score is not null then
      case
        when m.home_score > m.away_score then m.home_team_id
        when m.away_score > m.home_score then m.away_team_id
        when m.is_knockout and m.home_penalties is not null and m.away_penalties is not null then
          case when m.home_penalties > m.away_penalties then m.home_team_id
               when m.away_penalties > m.home_penalties then m.away_team_id end
      end
  end as winner_team_id
from public.matches m;

create or replace view public.championship_standings with (security_invoker = true) as
select
  t.championship_id,
  t.id as team_id,
  t.name as team_name,
  t.color,
  c.points_win,
  c.points_draw,
  c.points_loss,
  count(m.id) filter (where m.status = 'finished' and m.home_score is not null and m.away_score is not null)::int as played,
  count(m.id) filter (where m.status = 'finished' and (
    (m.home_team_id=t.id and m.home_score>m.away_score) or
    (m.away_team_id=t.id and m.away_score>m.home_score)))::int as wins,
  count(m.id) filter (where m.status = 'finished' and m.home_score=m.away_score and m.home_score is not null)::int as draws,
  count(m.id) filter (where m.status = 'finished' and (
    (m.home_team_id=t.id and m.home_score<m.away_score) or
    (m.away_team_id=t.id and m.away_score<m.home_score)))::int as losses,
  coalesce(sum(case when m.status='finished' and m.home_team_id=t.id then m.home_score
                    when m.status='finished' and m.away_team_id=t.id then m.away_score end),0)::int as goals_for,
  coalesce(sum(case when m.status='finished' and m.home_team_id=t.id then m.away_score
                    when m.status='finished' and m.away_team_id=t.id then m.home_score end),0)::int as goals_against,
  (coalesce(sum(case when m.status='finished' and m.home_team_id=t.id then m.home_score
                     when m.status='finished' and m.away_team_id=t.id then m.away_score end),0) -
   coalesce(sum(case when m.status='finished' and m.home_team_id=t.id then m.away_score
                     when m.status='finished' and m.away_team_id=t.id then m.home_score end),0))::int as goal_difference,
  (count(m.id) filter (where m.status = 'finished' and (
    (m.home_team_id=t.id and m.home_score>m.away_score) or
    (m.away_team_id=t.id and m.away_score>m.home_score))) * c.points_win +
   count(m.id) filter (where m.status = 'finished' and m.home_score=m.away_score and m.home_score is not null) * c.points_draw +
   count(m.id) filter (where m.status = 'finished' and (
    (m.home_team_id=t.id and m.home_score<m.away_score) or
    (m.away_team_id=t.id and m.away_score<m.home_score))) * c.points_loss)::numeric(10,2) as points
from public.teams t
join public.championships c on c.id=t.championship_id
left join public.matches m on m.championship_id=t.championship_id
  and not m.is_knockout and (m.home_team_id=t.id or m.away_team_id=t.id)
group by t.championship_id, t.id, t.name, t.color, c.points_win, c.points_draw, c.points_loss;

create table public.olympiads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  edition_year int not null default extract(year from now())::int,
  starts_on date,
  ends_on date,
  location text,
  rules text,
  description text,
  status text not null default 'planned' check (status in ('planned','ongoing','finished','cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger olympiads_updated before update on public.olympiads
  for each row execute function public.set_updated_at();

create table public.olympic_sports (
  id uuid primary key default gen_random_uuid(),
  olympiad_id uuid not null references public.olympiads(id) on delete cascade,
  name text not null,
  description text,
  rules text,
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  unique(olympiad_id, name)
);
create table public.olympic_participants (
  sport_id uuid not null references public.olympic_sports(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(sport_id, member_id)
);
create table public.medals (
  id uuid primary key default gen_random_uuid(),
  sport_id uuid not null references public.olympic_sports(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  medal text not null check (medal in ('gold','silver','bronze')),
  notes text,
  created_at timestamptz not null default now(),
  unique(sport_id, member_id)
);

create or replace view public.olympiad_medal_board with (security_invoker = true) as
select o.id as olympiad_id, fm.id as member_id, fm.full_name, fm.nickname, fm.photo_url,
  count(*) filter (where md.medal='gold')::int as gold,
  count(*) filter (where md.medal='silver')::int as silver,
  count(*) filter (where md.medal='bronze')::int as bronze,
  count(*)::int as total
from public.medals md
join public.olympic_sports os on os.id=md.sport_id
join public.olympiads o on o.id=os.olympiad_id
join public.family_members fm on fm.id=md.member_id
group by o.id, fm.id, fm.full_name, fm.nickname, fm.photo_url;

create or replace view public.overall_medal_board with (security_invoker = true) as
select fm.id as member_id, fm.full_name, fm.nickname, fm.photo_url,
  count(*) filter (where md.medal='gold')::int as gold,
  count(*) filter (where md.medal='silver')::int as silver,
  count(*) filter (where md.medal='bronze')::int as bronze,
  count(*)::int as total
from public.medals md
join public.family_members fm on fm.id=md.member_id
group by fm.id, fm.full_name, fm.nickname, fm.photo_url;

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

create or replace view public.member_trophies with (security_invoker = true) as
select fm.id as member_id, fm.full_name, fm.nickname, fm.photo_url,
  count(distinct cc.championship_id)::int as titles,
  count(distinct md.id) filter (where md.medal='gold')::int as gold_medals,
  count(distinct md.id)::int as total_medals
from public.family_members fm
left join public.team_members tm on tm.member_id=fm.id
left join public.championship_champions cc on cc.team_id=tm.team_id
left join public.medals md on md.member_id=fm.id
group by fm.id, fm.full_name, fm.nickname, fm.photo_url;

create table public.award_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger award_categories_updated before update on public.award_categories
  for each row execute function public.set_updated_at();

create table public.award_editions (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.award_categories(id) on delete restrict,
  year int not null default extract(year from now())::int,
  title text,
  ceremony_name text,
  description text,
  event_date date,
  status text not null default 'planned' check (status in ('planned','open','finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(category_id, year)
);
create trigger award_editions_updated before update on public.award_editions
  for each row execute function public.set_updated_at();

create table public.award_nominees (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.award_editions(id) on delete cascade,
  member_id uuid references public.family_members(id) on delete cascade,
  guest_name text,
  is_winner boolean not null default false,
  justification text,
  created_at timestamptz not null default now(),
  check ((member_id is not null and guest_name is null) or (member_id is null and length(btrim(guest_name)) > 0))
);
create unique index award_one_winner_per_edition on public.award_nominees(edition_id) where is_winner;
create unique index award_member_once_per_edition on public.award_nominees(edition_id, member_id) where member_id is not null;

create table public.elections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','open','closed')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  allow_blank boolean not null default true,
  allow_null boolean not null default true,
  eligibility_mode text not null default 'all' check (eligibility_mode in ('all','selected')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create trigger elections_updated before update on public.elections
  for each row execute function public.set_updated_at();

create table public.election_candidates (
  id uuid primary key,
  election_id uuid,
  candidate_number int,
  member_id uuid,
  guest_name text,
  subtitle text,
  created_at timestamptz
);
alter table public.election_candidates
  alter column id set default gen_random_uuid(),
  alter column election_id set not null,
  alter column candidate_number set not null,
  alter column created_at set default now(),
  alter column created_at set not null,
  add constraint election_candidate_election_fk foreign key (election_id) references public.elections(id) on delete cascade,
  add constraint election_candidate_member_fk foreign key (member_id) references public.family_members(id) on delete restrict,
  add constraint election_candidate_number_check check (candidate_number >= 0),
  add constraint election_candidate_number_unique unique(election_id, candidate_number),
  add constraint election_candidate_identity check ((member_id is not null and guest_name is null) or (member_id is null and length(btrim(guest_name)) > 0));
create table public.election_eligible_voters (
  election_id uuid not null references public.elections(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(election_id, user_id)
);
-- Propositalmente sem choice/candidate nesta tabela.
create table public.election_voter_receipts (
  election_id uuid not null references public.elections(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  voted_at timestamptz not null default now(),
  primary key(election_id, voter_id)
);
-- Propositalmente sem voter_id/user_id nesta tabela.
create table public.election_ballots (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.elections(id) on delete cascade,
  candidate_id uuid references public.election_candidates(id) on delete restrict,
  vote_type text not null check (vote_type in ('candidate','blank','null')),
  created_at timestamptz not null default now(),
  check ((vote_type='candidate' and candidate_id is not null) or (vote_type in ('blank','null') and candidate_id is null))
);

create or replace function public.cast_vote(
  p_election_id uuid,
  p_vote_type text,
  p_candidate_id uuid default null
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  e public.elections%rowtype;
  v_uid uuid := auth.uid();
  v_receipt public.election_voter_receipts%rowtype;
begin
  if v_uid is null then raise exception 'Autenticação obrigatória.'; end if;
  if p_vote_type not in ('candidate','blank','null') then raise exception 'Tipo de voto inválido.'; end if;

  select * into e from public.elections where id=p_election_id;
  if not found then raise exception 'Votação não encontrada.'; end if;
  if e.status <> 'open' or now() < e.starts_at or now() > e.ends_at then
    raise exception 'A votação não está aberta.';
  end if;
  if e.eligibility_mode='selected' and not exists(
    select 1 from public.election_eligible_voters where election_id=p_election_id and user_id=v_uid
  ) then raise exception 'Você não é elegível para esta votação.'; end if;

  if p_vote_type='candidate' then
    if p_candidate_id is null or not exists(
      select 1 from public.election_candidates where id=p_candidate_id and election_id=p_election_id
    ) then raise exception 'Candidato inválido para esta votação.'; end if;
  elsif p_vote_type='blank' then
    if not e.allow_blank then raise exception 'Voto em branco não habilitado.'; end if;
    p_candidate_id := null;
  else
    if not e.allow_null then raise exception 'Voto nulo não habilitado.'; end if;
    p_candidate_id := null;
  end if;

  insert into public.election_voter_receipts(election_id, voter_id)
  values (p_election_id, v_uid)
  on conflict (election_id, voter_id) do nothing
  returning * into v_receipt;
  if v_receipt.voter_id is null then raise exception 'Você já registrou seu voto nesta votação.'; end if;

  insert into public.election_ballots(election_id, candidate_id, vote_type)
  values (p_election_id, p_candidate_id, p_vote_type);

  return jsonb_build_object('ok', true, 'voted_at', v_receipt.voted_at);
end $$;

create or replace function public.election_results(p_election_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  e public.elections%rowtype;
  v_total int;
  v_rows jsonb;
begin
  if auth.uid() is null then raise exception 'Autenticação obrigatória.'; end if;
  select * into e from public.elections where id=p_election_id;
  if not found then raise exception 'Votação não encontrada.'; end if;
  if e.status <> 'closed' then raise exception 'Os resultados só ficam disponíveis após o encerramento.'; end if;

  select count(*) into v_total from public.election_ballots where election_id=p_election_id;
  select coalesce(jsonb_agg(row_to_json(r) order by r.votes desc, r.label), '[]'::jsonb)
  into v_rows from (
    select c.id as candidate_id, c.candidate_number,
      coalesce(fm.nickname, fm.full_name, c.guest_name) as label,
      count(b.id)::int as votes,
      case when v_total=0 then 0 else round(count(b.id)*100.0/v_total, 2) end as percentage
    from public.election_candidates c
    left join public.family_members fm on fm.id=c.member_id
    left join public.election_ballots b on b.candidate_id=c.id and b.vote_type='candidate'
    where c.election_id=p_election_id
    group by c.id, c.candidate_number, fm.nickname, fm.full_name, c.guest_name
  ) r;

  return jsonb_build_object(
    'election_id', p_election_id,
    'total', v_total,
    'candidates', v_rows,
    'blank', (select count(*) from public.election_ballots where election_id=p_election_id and vote_type='blank'),
    'null', (select count(*) from public.election_ballots where election_id=p_election_id and vote_type='null'),
    'turnout', (select count(*) from public.election_voter_receipts where election_id=p_election_id)
  );
end $$;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Geral',
  description text,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger documents_updated before update on public.documents
  for each row execute function public.set_updated_at();

create table public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Família',
  year int not null default extract(year from now())::int,
  related_type text check (related_type is null or related_type in ('event','championship','olympiad','award','project')),
  related_id uuid,
  description text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.gallery_albums(id) on delete cascade,
  storage_path text not null,
  caption text,
  taken_at date,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  objective text,
  description text,
  status text not null default 'active' check (status in ('planned','active','paused','finished','cancelled')),
  starts_on date,
  due_on date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_on is null or starts_on is null or due_on >= starts_on)
);
create trigger projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  role text not null default 'participant',
  created_at timestamptz not null default now(),
  primary key(project_id, member_id)
);
create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  assignee_member_id uuid references public.family_members(id) on delete set null,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done')),
  due_date date,
  position int not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger project_tasks_updated before update on public.project_tasks
  for each row execute function public.set_updated_at();

create or replace view public.project_progress with (security_invoker = true) as
select p.id as project_id, p.name,
  count(t.id)::int as total_tasks,
  count(t.id) filter (where t.status='done')::int as done_tasks,
  case when count(t.id)=0 then 0 else round(count(t.id) filter (where t.status='done')*100.0/count(t.id))::int end as progress
from public.projects p
left join public.project_tasks t on t.project_id=p.id
group by p.id, p.name;

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs(created_at desc);

create or replace function public.log_audit()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id text; v_actor uuid := auth.uid();
begin
  v_id := coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'));
  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (v_actor, lower(TG_OP), TG_TABLE_NAME, v_id, jsonb_build_object('table', TG_TABLE_NAME));
  if TG_OP = 'DELETE' then return old; else return new; end if;
end $$;

-- RLS em todas as tabelas, inclusive as que não têm policies de escrita.
do $$ declare t text; begin
  foreach t in array array[
    'profiles','family_members','activity_assignments','app_settings','event_categories','events','event_participants',
    'championships','teams','team_members','matches','match_stats','olympiads','olympic_sports',
    'olympic_participants','medals','award_categories','award_editions','award_nominees','elections',
    'election_candidates','election_eligible_voters','election_voter_receipts','election_ballots','documents',
    'gallery_albums','photos','projects','project_members','project_tasks','audit_logs'
  ] loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- Perfis e membros.
create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_self_update on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy profiles_admin_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy members_read on public.family_members for select to authenticated using (true);
create policy members_admin_insert on public.family_members for insert to authenticated with check (public.is_admin());
create policy members_admin_update on public.family_members for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy members_admin_delete on public.family_members for delete to authenticated using (public.is_admin());
create policy assignments_read on public.activity_assignments for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy assignments_admin on public.activity_assignments for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Configurações e categorias.
create policy settings_read on public.app_settings for select to authenticated using (true);
create policy settings_admin on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy event_categories_read on public.event_categories for select to authenticated using (true);
create policy event_categories_admin on public.event_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Eventos: administrador ou responsável atribuído.
create policy events_read on public.events for select to authenticated using (true);
create policy events_admin_insert on public.events for insert to authenticated with check (public.is_admin());
create policy events_scoped_update on public.events for update to authenticated using (public.can_manage_scope('event',id)) with check (public.can_manage_scope('event',id));
create policy events_admin_delete on public.events for delete to authenticated using (public.is_admin());
create policy event_participants_read on public.event_participants for select to authenticated using (true);
create policy event_participants_self on public.event_participants for all to authenticated
  using (public.is_admin() or exists(select 1 from public.family_members fm where fm.id=member_id and fm.user_id=auth.uid()))
  with check (public.is_admin() or exists(select 1 from public.family_members fm where fm.id=member_id and fm.user_id=auth.uid()));
create policy event_participants_manager on public.event_participants for all to authenticated
  using (public.can_manage_scope('event',event_id)) with check (public.can_manage_scope('event',event_id));

-- Campeonatos e filhos.
create policy championships_read on public.championships for select to authenticated using (true);
create policy championships_admin_insert on public.championships for insert to authenticated with check (public.is_admin());
create policy championships_scoped_update on public.championships for update to authenticated using (public.can_manage_scope('championship',id)) with check (public.can_manage_scope('championship',id));
create policy championships_admin_delete on public.championships for delete to authenticated using (public.is_admin());
create policy teams_read on public.teams for select to authenticated using (true);
create policy teams_manage on public.teams for all to authenticated using (public.can_manage_scope('championship',championship_id)) with check (public.can_manage_scope('championship',championship_id));
create policy team_members_read on public.team_members for select to authenticated using (true);
create policy team_members_manage on public.team_members for all to authenticated
  using (exists(select 1 from public.teams t where t.id=team_id and public.can_manage_scope('championship',t.championship_id)))
  with check (exists(select 1 from public.teams t where t.id=team_id and public.can_manage_scope('championship',t.championship_id)));
create policy matches_read on public.matches for select to authenticated using (true);
create policy matches_manage on public.matches for all to authenticated using (public.can_manage_scope('championship',championship_id)) with check (public.can_manage_scope('championship',championship_id));
create policy match_stats_read on public.match_stats for select to authenticated using (true);
create policy match_stats_manage on public.match_stats for all to authenticated
  using (exists(select 1 from public.matches m where m.id=match_id and public.can_manage_scope('championship',m.championship_id)))
  with check (exists(select 1 from public.matches m where m.id=match_id and public.can_manage_scope('championship',m.championship_id)));

-- Olimpíadas.
create policy olympiads_read on public.olympiads for select to authenticated using (true);
create policy olympiads_admin_insert on public.olympiads for insert to authenticated with check (public.is_admin());
create policy olympiads_scoped_update on public.olympiads for update to authenticated using (public.can_manage_scope('olympiad',id)) with check (public.can_manage_scope('olympiad',id));
create policy olympiads_admin_delete on public.olympiads for delete to authenticated using (public.is_admin());
create policy olympic_sports_read on public.olympic_sports for select to authenticated using (true);
create policy olympic_sports_manage on public.olympic_sports for all to authenticated using (public.can_manage_scope('olympiad',olympiad_id)) with check (public.can_manage_scope('olympiad',olympiad_id));
create policy olympic_participants_read on public.olympic_participants for select to authenticated using (true);
create policy olympic_participants_manage on public.olympic_participants for all to authenticated
  using (exists(select 1 from public.olympic_sports s where s.id=sport_id and public.can_manage_scope('olympiad',s.olympiad_id)))
  with check (exists(select 1 from public.olympic_sports s where s.id=sport_id and public.can_manage_scope('olympiad',s.olympiad_id)));
create policy medals_read on public.medals for select to authenticated using (true);
create policy medals_manage on public.medals for all to authenticated
  using (exists(select 1 from public.olympic_sports s where s.id=sport_id and public.can_manage_scope('olympiad',s.olympiad_id)))
  with check (exists(select 1 from public.olympic_sports s where s.id=sport_id and public.can_manage_scope('olympiad',s.olympiad_id)));

-- Premiações.
create policy award_categories_read on public.award_categories for select to authenticated using (true);
create policy award_categories_admin on public.award_categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy award_editions_read on public.award_editions for select to authenticated using (true);
create policy award_editions_admin on public.award_editions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy award_nominees_read on public.award_nominees for select to authenticated using (true);
create policy award_nominees_admin on public.award_nominees for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Votação: recibo separado da cédula. Cédulas não têm policy de SELECT/INSERT para clientes.
create policy elections_read on public.elections for select to authenticated using (status <> 'draft' or public.is_admin());
create policy elections_admin on public.elections for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy candidates_read on public.election_candidates for select to authenticated
  using (public.is_admin() or exists(select 1 from public.elections e where e.id=election_id and e.status <> 'draft'));
create policy candidates_admin on public.election_candidates for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy eligible_read on public.election_eligible_voters for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy eligible_admin on public.election_eligible_voters for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy receipts_read on public.election_voter_receipts for select to authenticated using (voter_id=auth.uid() or public.is_admin());
-- Sem policy em election_ballots: nem administrador lê cédulas pela API.

-- Documentos e galeria.
create policy documents_read on public.documents for select to authenticated using (true);
create policy documents_insert on public.documents for insert to authenticated with check (public.is_admin() or uploaded_by=auth.uid());
create policy documents_update on public.documents for update to authenticated using (public.is_admin() or uploaded_by=auth.uid()) with check (public.is_admin() or uploaded_by=auth.uid());
create policy documents_delete on public.documents for delete to authenticated using (public.is_admin() or uploaded_by=auth.uid());
create policy albums_read on public.gallery_albums for select to authenticated using (true);
create policy albums_insert on public.gallery_albums for insert to authenticated with check (public.is_admin() or created_by=auth.uid());
create policy albums_update on public.gallery_albums for update to authenticated using (public.is_admin() or created_by=auth.uid()) with check (public.is_admin() or created_by=auth.uid());
create policy albums_delete on public.gallery_albums for delete to authenticated using (public.is_admin() or created_by=auth.uid());
create policy photos_read on public.photos for select to authenticated using (true);
create policy photos_insert on public.photos for insert to authenticated with check (public.is_admin() or uploaded_by=auth.uid());
create policy photos_update on public.photos for update to authenticated using (public.is_admin() or uploaded_by=auth.uid()) with check (public.is_admin() or uploaded_by=auth.uid());
create policy photos_delete on public.photos for delete to authenticated using (public.is_admin() or uploaded_by=auth.uid());

-- Projetos.
create policy projects_read on public.projects for select to authenticated using (true);
create policy projects_admin_insert on public.projects for insert to authenticated with check (public.is_admin());
create policy projects_scoped_update on public.projects for update to authenticated using (public.can_manage_scope('project',id)) with check (public.can_manage_scope('project',id));
create policy projects_admin_delete on public.projects for delete to authenticated using (public.is_admin());
create policy project_members_read on public.project_members for select to authenticated using (true);
create policy project_members_manage on public.project_members for all to authenticated
  using (public.can_manage_scope('project',project_id)) with check (public.can_manage_scope('project',project_id));
create policy tasks_read on public.project_tasks for select to authenticated using (true);
create policy tasks_manage on public.project_tasks for all to authenticated
  using (public.can_manage_scope('project',project_id)) with check (public.can_manage_scope('project',project_id));

-- Auditoria: somente admin lê; triggers security definer gravam.
create policy audit_admin_read on public.audit_logs for select to authenticated using (public.is_admin());

-- Auditoria automática das entidades principais.
do $$ declare t text; begin
  foreach t in array array[
    'family_members','events','championships','matches','olympiads','medals','award_categories',
    'award_editions','award_nominees','elections','election_candidates','documents','gallery_albums',
    'projects','project_tasks','app_settings','profiles'
  ] loop
    execute format('create trigger audit_%I after insert or update or delete on public.%I for each row execute function public.log_audit()', t, t);
  end loop;
end $$;

-- Privilégios compatíveis com os defaults do Supabase; a RLS continua sendo a barreira real.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Funções sensíveis não ficam abertas ao público anônimo.
revoke all on function public.cast_vote(uuid,text,uuid) from public;
revoke all on function public.election_results(uuid) from public;
grant execute on function public.cast_vote(uuid,text,uuid) to authenticated;
grant execute on function public.election_results(uuid) to authenticated;
revoke insert, update, delete on public.election_voter_receipts from anon, authenticated;
revoke insert, update, delete on public.election_ballots from anon, authenticated;
revoke select on public.election_ballots from anon, authenticated;

-- Storage privado.
insert into storage.buckets(id, name, public) values
  ('avatars','avatars',false), ('documents','documents',false), ('gallery','gallery',false)
on conflict (id) do nothing;
create policy storage_read_authenticated on storage.objects for select to authenticated using (bucket_id in ('avatars','documents','gallery'));
create policy storage_insert_authenticated on storage.objects for insert to authenticated with check (bucket_id in ('avatars','documents','gallery'));
create policy storage_update_owner on storage.objects for update to authenticated using (bucket_id in ('avatars','documents','gallery') and (owner=auth.uid() or public.is_admin()));
create policy storage_delete_owner on storage.objects for delete to authenticated using (bucket_id in ('avatars','documents','gallery') and (owner=auth.uid() or public.is_admin()));
