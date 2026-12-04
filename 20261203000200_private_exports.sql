-- Exportação de cédulas sem data/hora ou identificador, reduzindo correlação com recibos.
create or replace function public.export_anonymous_ballots(p_election_id uuid)
returns table(election_id uuid, candidate_id uuid, vote_type text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'Acesso restrito a administradores.'; end if;
  if not exists(select 1 from public.elections where id=p_election_id and status='closed') then
    raise exception 'Cédulas só podem ser exportadas após o encerramento da votação.';
  end if;
  return query
    select b.election_id, b.candidate_id, b.vote_type
    from public.election_ballots b
    where b.election_id=p_election_id
    order by b.vote_type, b.candidate_id;
end $$;
revoke all on function public.export_anonymous_ballots(uuid) from public;
grant execute on function public.export_anonymous_ballots(uuid) to authenticated;
