begin;
alter table public.store_banners add column kind text not null default 'banner' check(kind in ('banner','logo'));
create or replace function private.guard_banner_limits() returns trigger language plpgsql security definer set search_path='' as $$
declare lim bigint; used bigint;
begin
 perform 1 from public.organizations where id=new.organization_id for update;
 if new.kind='banner' then
 if not public.has_feature(new.organization_id,'customization') then raise exception 'Personalização exige plano compatível'; end if;
 if (select count(*) from public.store_banners where store_id=new.store_id and kind='banner')>=5 then raise exception 'Use até cinco banners por loja'; end if;
 else
 if (select count(*) from public.store_banners where store_id=new.store_id and kind='logo')>=2 then raise exception 'Há uma substituição de logo pendente. Tente novamente.'; end if;
 end if;
 select storage_bytes into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=new.organization_id;
 select (select coalesce(sum(bytes),0) from public.product_images where organization_id=new.organization_id)+(select coalesce(sum(bytes),0) from public.store_banners where organization_id=new.organization_id) into used;
 if used+new.bytes>lim then raise exception 'Limite de armazenamento atingido'; end if;
 return new;
end $$;
do $migration$
declare definition text;
begin
 definition:=pg_get_functiondef('public.save_store(uuid,jsonb)'::regprocedure);
 definition:=replace(definition,'from public.store_banners where store_id=target',$patch$from public.store_banners where store_id=target and kind='banner'$patch$);
 definition:=replace(definition,'where id=banner_id and store_id=target and organization_id=org',$patch$where id=banner_id and store_id=target and organization_id=org and kind='banner'$patch$);
 execute definition;
 definition:=pg_get_functiondef('public.public_store(text)'::regprocedure);
 definition:=replace(definition,'from public.store_banners where store_id=(result->>''id'')::uuid',$patch$from public.store_banners where store_id=(result->>'id')::uuid and kind='banner'$patch$);
 execute definition;
end $migration$;
commit;
