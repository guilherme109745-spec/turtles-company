-- Depois de aberta, a configuração da urna não pode mais ser alterada.
create or replace function public.protect_open_election()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if TG_TABLE_NAME = 'elections' then
    if old.status <> 'draft' then
      if new.starts_at is distinct from old.starts_at
        or new.ends_at is distinct from old.ends_at
        or new.allow_blank is distinct from old.allow_blank
        or new.allow_null is distinct from old.allow_null
        or new.eligibility_mode is distinct from old.eligibility_mode then
        raise exception 'Período, regras e elegibilidade não podem mudar após a abertura.';
      end if;
      if old.status = 'closed' and new.status <> 'closed' then
        raise exception 'Uma votação encerrada não pode ser reaberta.';
      end if;
      if old.status = 'open' and new.status not in ('open','closed') then
        raise exception 'Transição de situação inválida.';
      end if;
    end if;
    return new;
  end if;

  if exists(select 1 from public.elections where id = coalesce(new.election_id, old.election_id) and status <> 'draft') then
    raise exception 'Candidatos e elegíveis só podem ser alterados enquanto a votação é rascunho.';
  end if;
  if TG_OP = 'DELETE' then return old; else return new; end if;
end $$;

create trigger protect_election_configuration before update on public.elections
  for each row execute function public.protect_open_election();
create trigger protect_candidates_after_open before insert or update or delete on public.election_candidates
  for each row execute function public.protect_open_election();
create trigger protect_eligibility_after_open before insert or update or delete on public.election_eligible_voters
  for each row execute function public.protect_open_election();
