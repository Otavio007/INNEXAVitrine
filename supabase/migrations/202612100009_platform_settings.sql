begin;
create table public.platform_settings (
 id text primary key, value jsonb not null default '{}', public_read boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
create policy settings_read on public.platform_settings for select using(public_read);
create policy settings_admin on public.platform_settings for all to authenticated using(public.is_platform_admin()) with check(public.is_platform_admin());
insert into public.platform_settings(id,value,public_read) values('company','{"name":"INNEXA","support_email":"","legal_identity":""}',true);
grant select on public.platform_settings to anon,authenticated;
grant all on public.platform_settings to service_role;
create function public.save_platform_plan(target text,data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare feature_row jsonb;
begin
 if not public.is_platform_admin() then raise exception 'Acesso restrito'; end if;
 perform 1 from public.plans where id=target for update;
 if not found then raise exception 'Plano inválido'; end if;
 if target='free' and (data->>'price_cents')::integer<>0 then raise exception 'O plano Gratuito deve permanecer gratuito'; end if;
 update public.plans set name=data->>'name',price_cents=(data->>'price_cents')::integer,
 stores_limit=(data->>'stores_limit')::integer,products_limit=(data->>'products_limit')::integer,
 storage_bytes=(data->>'storage_bytes')::bigint,photos_limit=(data->>'photos_limit')::integer,
 variants_limit=(data->>'variants_limit')::integer,users_limit=(data->>'users_limit')::integer,
 active=(data->>'active')::boolean where id=target;
 for feature_row in select value from jsonb_array_elements(coalesce(data->'features','[]')) loop
 update public.plan_features set enabled=(feature_row->>'enabled')::boolean where plan_id=target and feature=feature_row->>'feature';
 end loop;
 insert into public.audit_logs(actor_id,action,after_data) values(auth.uid(),'platform_plan_updated',jsonb_build_object('plan',target,'configuration',data));
end $$;
drop policy read_plans on public.plans;
create policy read_plans on public.plans for select using(active);
create policy current_plan_read on public.plans for select to authenticated using(exists(select 1 from public.organizations o where o.plan_id=plans.id and public.can_access(o.id)));
revoke all on function public.save_platform_plan(text,jsonb) from public;
grant execute on function public.save_platform_plan(text,jsonb) to authenticated;
commit;
