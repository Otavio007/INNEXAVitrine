begin;
create function public.consume_request_limit(bucket text, maximum integer, seconds integer) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 insert into private.rate_limits(key,hits) values(bucket,1) on conflict(key) do update
 set hits=case when private.rate_limits.window_start<now()-make_interval(secs=>seconds) then 1 else private.rate_limits.hits+1 end,
 window_start=case when private.rate_limits.window_start<now()-make_interval(secs=>seconds) then now() else private.rate_limits.window_start end returning hits into n;
 return n<=maximum;
end $$;
create function private.apply_plan(org uuid, target text) returns void language plpgsql security definer set search_path='' as $$
declare limits public.plans; keep_stores uuid[]; keep_products uuid[];
begin
 perform 1 from public.organizations where id=org for update;
 select * into limits from public.plans where id=target;
 if not found then raise exception 'Plano inexistente'; end if;
 update public.organizations set plan_id=target where id=org;
 select coalesce(array_agg(id),'{}') into keep_stores from (select id from public.stores where organization_id=org order by published desc,created_at,id limit limits.stores_limit) s;
 update public.stores set published=false where organization_id=org and not(id=any(keep_stores));
 select coalesce(array_agg(product_id),'{}') into keep_products from (select sp.product_id,min(sp.position) pos,min(p.created_at) added from public.store_products sp join public.products p on p.id=sp.product_id
 where sp.organization_id=org and sp.store_id=any(keep_stores) and sp.published group by sp.product_id order by pos,added,sp.product_id limit limits.products_limit) p;
 update public.store_products set published=false where organization_id=org and (not(product_id=any(keep_products)) or not(store_id=any(keep_stores)));
 insert into public.audit_logs(organization_id,action,after_data) values(org,'plan_applied',jsonb_build_object('plan',target));
end $$;
create function public.reconcile_entitlements() returns integer language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions; n integer:=0;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 for sub in select * from public.subscriptions where paid_until is not null and paid_until<=now() and status<>'expired' for update loop
 if sub.cancel_at_period_end then
 perform private.apply_plan(sub.organization_id,'free');update public.subscriptions set status='expired' where id=sub.id;n:=n+1;
 elsif sub.paid_until+interval '7 days'<=now() then
 perform private.apply_plan(sub.organization_id,'free');update public.subscriptions set status='expired' where id=sub.id;n:=n+1;
 else update public.subscriptions set status='past_due' where id=sub.id;
 end if;
 end loop;
 delete from private.rate_limits where window_start<now()-interval '1 day';
 return n;
end $$;
-- Plan downgrade protection also applies to direct catalogue publications.
create function private.guard_publication() returns trigger language plpgsql security definer set search_path='' as $$
declare limits public.plans; n integer;
begin
 perform 1 from public.organizations where id=new.organization_id for update;
 select p.* into limits from public.plans p join public.organizations o on o.plan_id=p.id where o.id=new.organization_id;
 if tg_table_name='stores' and new.published then
 select count(*) into n from public.stores where organization_id=new.organization_id and published and id<>new.id;
 if n>=limits.stores_limit then raise exception 'Limite de lojas publicadas'; end if;
 elsif tg_table_name='store_products' and new.published then
 select count(distinct product_id) into n from public.store_products where organization_id=new.organization_id and published and product_id<>new.product_id;
 if n>=limits.products_limit then raise exception 'Limite de produtos publicados'; end if;
 end if;
 return new;
end $$;
create trigger store_publication before insert or update of published on public.stores for each row execute function private.guard_publication();
create trigger product_publication before insert or update of published on public.store_products for each row execute function private.guard_publication();
-- Private bucket: signed image URLs are issued only after catalogue access checks.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('catalogue','catalogue',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy catalogue_download on storage.objects for select to authenticated using(bucket_id='catalogue' and public.can_access((storage.foldername(name))[1]::uuid));
-- Uploads go through the server after compression and quota checks; no arbitrary client insert policy.
revoke all on all functions in schema public from public;
grant execute on function public.consume_request_limit(text,integer,integer),public.reconcile_entitlements() to service_role;
grant execute on function public.public_store(text) to anon,authenticated,service_role;
grant execute on function public.is_platform_admin(),public.can_access(uuid,text,uuid),public.has_feature(uuid,text),public.create_organization(text,text,text,text,text),public.save_store(uuid,jsonb),public.save_store_product(uuid,uuid,jsonb),public.set_member(uuid,uuid,text[],uuid[],boolean),public.change_order(uuid,text,uuid[]),public.adjust_stock(uuid,uuid,integer,text) to authenticated;
grant execute on function public.create_request(uuid,uuid,jsonb,jsonb) to service_role;
commit;
