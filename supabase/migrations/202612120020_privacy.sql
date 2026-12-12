begin;
-- Evidence of monthly subscription acknowledgement; clients cannot forge rows directly.
create table public.billing_acknowledgements (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id), plan_id text not null references public.plans(id),
 price_cents integer not null check(price_cents>0), notice_version text not null,
 created_at timestamptz not null default now()
);
alter table public.billing_acknowledgements enable row level security;
revoke all on public.billing_acknowledgements from anon,authenticated;
grant all on public.billing_acknowledgements to service_role;

alter table public.orders add column closed_at timestamptz;
alter table public.orders add column cpf_erased_at timestamptz;
-- Historical closures: use audit evidence when available. Otherwise start the clock now,
-- never invent an old closure based on creation time.
update public.orders o set closed_at=coalesce((select max(a.created_at) from public.audit_logs a
 where a.entity_id=o.id and a.action='order_status' and a.after_data->>'status' in ('completed','cancelled')),now())
 where status in ('completed','cancelled');
create function private.order_privacy_clock() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if old.cpf_erased_at is not null then new.buyer_cpf:=null; new.cpf_erased_at:=old.cpf_erased_at; end if;
  if auth.role()<>'service_role' then new.cpf_erased_at:=old.cpf_erased_at; end if;
  new.closed_at:=old.closed_at;
 end if;
 if new.status in ('completed','cancelled') and new.closed_at is null then new.closed_at:=now(); end if;
 return new;
end $$;
create trigger order_privacy_clock before insert or update on public.orders for each row execute function private.order_privacy_clock();
create index orders_cpf_retention on public.orders(closed_at) where buyer_cpf is not null;
create table private.privacy_purges (
 user_id uuid primary key, started_at timestamptz not null default now(), organization_ids uuid[] not null,
 database_erased_at timestamptz, auth_erased_at timestamptz, last_error_code text, last_attempt_at timestamptz
);
-- No name/email/CPF in the restricted evidence archive. Review necessity annually.
create table private.privacy_financial_evidence (
 organization_ref uuid primary key, archived_at timestamptz not null default now(),
 review_at timestamptz not null default now()+interval '1 year',
 purpose text not null default 'Comprovação de contratação, cobrança e exercício de direitos; revisar necessidade de conservação',
 subscriptions jsonb not null, payments jsonb not null, acknowledgements jsonb not null
);
create function public.privacy_maintenance() returns integer language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 update public.orders set buyer_cpf=null,cpf_erased_at=now()
 where buyer_cpf is not null and status in ('completed','cancelled') and closed_at<=now()-interval '30 days';
 get diagnostics affected=row_count;
 delete from private.rate_limits where window_start<now()-interval '1 day';
 return affected;
end $$;
create function public.claim_privacy_purge(actor uuid) returns uuid[] language plpgsql security definer set search_path='' as $$
declare ids uuid[];
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 perform 1 from public.profiles where id=actor and disabled_at<=now()-interval '90 days' for update;
 if not found then raise exception 'Conta ainda recuperável ou ativa'; end if;
 perform 1 from public.organizations where owner_id=actor for update;
 if exists(select 1 from public.organizations where owner_id=actor and (deactivated_at is null or deactivated_at>now()-interval '90 days')) then raise exception 'Empresa ainda recuperável'; end if;
 if exists(select 1 from public.subscriptions s join public.organizations o on o.id=s.organization_id where o.owner_id=actor and s.provider_id is not null and not s.cancel_at_period_end) then raise exception 'Renovação ainda não encerrada'; end if;
 select coalesce(array_agg(id),'{}') into ids from public.organizations where owner_id=actor;
 insert into private.privacy_purges(user_id,organization_ids) values(actor,ids) on conflict(user_id) do nothing;
 return (select organization_ids from private.privacy_purges where user_id=actor);
end $$;
-- Prevent recovery racing with removal of files or identity.
alter function public.reactivate_account(uuid) rename to reactivate_account_before_privacy;
revoke all on function public.reactivate_account_before_privacy(uuid) from public,anon,authenticated,service_role;
create function public.reactivate_account(actor uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 perform 1 from public.profiles where id=actor for update;
 if exists(select 1 from private.privacy_purges where user_id=actor) or exists(select 1 from public.profiles where id=actor and disabled_at<=now()-interval '90 days') then raise exception 'Prazo de recuperação encerrado'; end if;
 perform public.reactivate_account_before_privacy(actor);
end $$;
create function public.erase_privacy_account(actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare org uuid; ids uuid[];
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select organization_ids into ids from private.privacy_purges where user_id=actor for update;
 if not found then raise exception 'Exclusão não preparada'; end if;
 if exists(select 1 from private.privacy_purges where user_id=actor and database_erased_at is not null) then return; end if;
 if exists(select 1 from public.profiles where id=actor and (disabled_at is null or disabled_at>now()-interval '90 days')) then raise exception 'Conta não elegível'; end if;
 foreach org in array ids loop
  if not exists(select 1 from public.organizations where id=org and owner_id=actor and deactivated_at<=now()-interval '90 days') then raise exception 'Empresa não elegível'; end if;
  insert into private.privacy_financial_evidence(organization_ref,subscriptions,payments,acknowledgements)
  select org,
   coalesce((select jsonb_agg(jsonb_build_object('provider_id',provider_id,'plan',plan_id,'status',status,'paid_until',paid_until,'created_at',created_at)) from public.subscriptions where organization_id=org),'[]'),
   coalesce((select jsonb_agg(jsonb_build_object('provider_id',provider_id,'status',status,'amount_cents',amount_cents,'currency',currency,'paid_at',paid_at)) from public.payments where organization_id=org),'[]'),
   coalesce((select jsonb_agg(jsonb_build_object('plan',plan_id,'price_cents',price_cents,'notice_version',notice_version,'created_at',created_at)) from public.billing_acknowledgements where organization_id=org),'[]')
  on conflict(organization_ref) do nothing;
  delete from public.organizations where id=org;
 end loop;
 -- Preserve other businesses and their staff. Remove only the deleted person's links.
 delete from public.organization_members where user_id=actor;
 update public.audit_logs set actor_id=null,before_data=null,after_data=null where actor_id=actor;
 update public.stock_movements set actor_id=null where actor_id=actor;
 delete from public.billing_acknowledgements where user_id=actor;
 update private.privacy_purges set database_erased_at=now(),last_error_code=null where user_id=actor;
end $$;
create function public.privacy_purge_queue() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
 select p.id as user_id,j.organization_ids,j.database_erased_at,j.last_attempt_at from public.profiles p left join private.privacy_purges j on j.user_id=p.id where p.disabled_at<=now()-interval '90 days'
 union all select user_id,organization_ids,database_erased_at,last_attempt_at from private.privacy_purges j where auth_erased_at is null and not exists(select 1 from public.profiles where id=j.user_id)
 order by last_attempt_at nulls first limit 2) x);
end $$;
create function public.finish_privacy_purge(actor uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 update private.privacy_purges set auth_erased_at=now(),last_error_code=null where user_id=actor and database_erased_at is not null;
end $$;
create function public.note_privacy_attempt(actor uuid, failed boolean default false) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 update private.privacy_purges set last_attempt_at=now(),last_error_code=case when failed then 'retry_required' else null end where user_id=actor;
end $$;
revoke all on function public.note_privacy_attempt(uuid,boolean) from public,anon,authenticated;
grant execute on function public.note_privacy_attempt(uuid,boolean) to service_role;
revoke all on function public.privacy_maintenance(), public.claim_privacy_purge(uuid),public.reactivate_account(uuid),public.erase_privacy_account(uuid),public.privacy_purge_queue(),public.finish_privacy_purge(uuid) from public,anon,authenticated;
grant execute on function public.privacy_maintenance(), public.claim_privacy_purge(uuid),public.reactivate_account(uuid),public.erase_privacy_account(uuid),public.privacy_purge_queue(),public.finish_privacy_purge(uuid) to service_role;
commit;
