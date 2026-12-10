begin;
alter table public.profiles add column disabled_at timestamptz;
alter table public.organizations add column deactivated_at timestamptz;
alter table public.organizations add column deactivation_previous_blocked boolean not null default false;

create or replace function public.is_platform_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.platform_admins where user_id=auth.uid())
 and not exists(select 1 from public.profiles where id=auth.uid() and disabled_at is not null);
$$;
create or replace function public.can_access(org uuid,permission text default 'read',shop uuid default null) returns boolean language sql stable security definer set search_path='' as $$
 select public.is_platform_admin() or (
 not exists(select 1 from public.profiles where id=auth.uid() and disabled_at is not null)
 and exists(select 1 from public.organizations o where o.id=org and o.deactivated_at is null)
 and exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=auth.uid()
 and (m.role='owner' or ((permission='read' or permission=any(m.permissions)) and (shop is null or shop=any(m.store_ids)))))
 );
$$;
drop policy own_profile on public.profiles;
create policy own_profile_read on public.profiles for select to authenticated using(id=auth.uid());
create policy own_profile_insert on public.profiles for insert to authenticated with check(id=auth.uid() and disabled_at is null);
create policy own_profile_update on public.profiles for update to authenticated using(id=auth.uid() and disabled_at is null) with check(id=auth.uid() and disabled_at is null);

create function private.guard_disabled_actor() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.role()='authenticated' and exists(select 1 from public.profiles where id=auth.uid() and disabled_at is not null) then raise exception 'Conta desativada'; end if;
 return coalesce(new,old);
end $$;
create trigger disabled_actor before insert on public.organizations for each row execute function private.guard_disabled_actor();
create trigger disabled_member_actor before insert or update or delete on public.organization_members for each row execute function private.guard_disabled_actor();
create function private.keep_deactivated_blocked() returns trigger language plpgsql set search_path='' as $$
begin
 if new.deactivated_at is not null and not new.blocked then raise exception 'Reative a conta antes de desbloquear a empresa'; end if;
 return new;
end $$;
create trigger keep_deactivated_blocked before insert or update on public.organizations for each row execute function private.keep_deactivated_blocked();

create function public.deactivate_account(actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare org record;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 for org in select id from public.organizations where owner_id=actor and deactivated_at is null for update loop
 update public.organizations set deactivation_previous_blocked=blocked,blocked=true,deactivated_at=now() where id=org.id;
 insert into public.audit_logs(organization_id,actor_id,action) values(org.id,actor,'account_deactivated');
 end loop;
 insert into public.profiles(id,disabled_at) values(actor,now()) on conflict(id) do update set disabled_at=coalesce(public.profiles.disabled_at,excluded.disabled_at);
end $$;
create function public.reactivate_account(actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare org record;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 update public.profiles set disabled_at=null where id=actor;
 for org in select id from public.organizations where owner_id=actor and deactivated_at is not null for update loop
 update public.organizations set blocked=deactivation_previous_blocked,deactivated_at=null where id=org.id;
 insert into public.audit_logs(organization_id,action) values(org.id,'account_reactivated');
 end loop;
 -- Recovery does not restart a cancelled recurring payment automatically.
end $$;
revoke all on function public.deactivate_account(uuid),public.reactivate_account(uuid) from public;
grant execute on function public.deactivate_account(uuid),public.reactivate_account(uuid) to service_role;
commit;
