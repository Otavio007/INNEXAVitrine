begin;
alter table public.organization_members add column active boolean not null default true;
create or replace function public.can_access(org uuid,permission text default 'read',shop uuid default null) returns boolean language sql stable security definer set search_path='' as $$
 select public.is_platform_admin() or (
 not exists(select 1 from public.profiles where id=auth.uid() and disabled_at is not null)
 and exists(select 1 from public.organizations o where o.id=org and o.deactivated_at is null)
 and exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=auth.uid() and m.active
 and (m.role='owner' or ((permission='read' or permission=any(m.permissions)) and (shop is null or shop=any(m.store_ids)))))
 );
$$;
create function public.set_member_active(org uuid,member_user uuid,enabled boolean) returns void language plpgsql security definer set search_path='' as $$
declare lim integer; target public.organization_members;
begin
 if enabled is null then raise exception 'Estado inválido'; end if;
 perform 1 from public.organizations where id=org and owner_id=auth.uid() and deactivated_at is null for update;
 if not found or not public.can_access(org,'settings',null) then raise exception 'Somente o proprietário ativo'; end if;
 select * into target from public.organization_members where organization_id=org and user_id=member_user for update;
 if not found then raise exception 'Funcionário não encontrado'; end if;
 if target.role='owner' or member_user=auth.uid() then raise exception 'Não altere o acesso do proprietário'; end if;
 if enabled and not target.active then
 select users_limit into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=org;
 if (select count(*) from public.organization_members where organization_id=org and active)>=lim then raise exception 'Limite de usuários ativos atingido'; end if;
 end if;
 update public.organization_members set active=enabled where id=target.id;
 insert into public.audit_logs(organization_id,actor_id,action,entity_id,before_data,after_data) values(org,auth.uid(),'member_access',target.id,jsonb_build_object('active',target.active),jsonb_build_object('active',enabled));
end $$;
revoke all on function public.set_member_active(uuid,uuid,boolean) from public,anon;
grant execute on function public.set_member_active(uuid,uuid,boolean) to authenticated;
-- Inactive staff do not consume an active team seat.
do $migration$
declare definition text;
begin
 definition:=pg_get_functiondef('public.set_member(uuid,uuid,text[],uuid[],boolean)'::regprocedure);
 definition:=replace(definition,'where organization_id=org)>=lim','where organization_id=org and active)>=lim');
 execute definition;
end $migration$;
commit;
