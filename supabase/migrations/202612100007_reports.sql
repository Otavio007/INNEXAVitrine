begin;
create function public.store_report(shop uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare org uuid;
begin
 select organization_id into org from public.stores where id=shop;
 if not public.can_access(org,'reports',shop) or not public.has_feature(org,'statistics') then raise exception 'Relatórios exigem permissão e plano compatível'; end if;
 return jsonb_build_object('views',(select count(*) from public.analytics_events where store_id=shop and event='store_view'),
 'requests',(select count(*) from public.orders where store_id=shop),
 'confirmed',(select count(*) from public.orders where store_id=shop and confirmed_at is not null and status<>'cancelled'),
 'top_products',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select p.name,count(*) views from public.analytics_events e join public.products p on p.id=e.product_id where e.store_id=shop and e.event='product_view' group by p.id,p.name order by views desc limit 10) x),
 'low_stock',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select p.name,s.stock,s.low_stock from public.store_products s join public.products p on p.id=s.product_id where s.store_id=shop and s.stock_mode<>'untracked' and s.stock<=s.low_stock) x),
 'advanced',case when public.has_feature(org,'advanced_reports') then jsonb_build_object('completed_value_cents',(select coalesce(sum(subtotal_cents+delivery_fee_cents),0) from public.orders where store_id=shop and status='completed' and not has_inquiry),
 'by_status',(select jsonb_object_agg(status,n) from(select status,count(*) n from public.orders where store_id=shop group by status)x)) else null end);
end $$;
create function public.record_analytics(shop uuid,kind text,item uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare org uuid;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 if kind not in ('store_view','product_view') then raise exception 'Evento inválido'; end if;
 select s.organization_id into org from public.stores s join public.organizations o on o.id=s.organization_id where s.id=shop and s.published and not s.blocked and not o.blocked;
 if org is null then return; end if;
 if item is not null and not exists(select 1 from public.store_products where store_id=shop and product_id=item and published) then return; end if;
 insert into public.analytics_events(organization_id,store_id,product_id,event) values(org,shop,item,kind);
end $$;
create function private.member_quota() returns trigger language plpgsql security definer set search_path='' as $$
declare lim integer;
begin
 perform 1 from public.organizations where id=new.organization_id for update;
 select p.users_limit into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=new.organization_id;
 if (select count(*) from public.organization_members where organization_id=new.organization_id)>=lim then raise exception 'Limite de usuários'; end if;
 return new;
end $$;
create trigger member_quota before insert on public.organization_members for each row execute function private.member_quota();
revoke all on function public.store_report(uuid),public.record_analytics(uuid,text,uuid) from public;
grant execute on function public.store_report(uuid) to authenticated;
grant execute on function public.record_analytics(uuid,text,uuid) to service_role;
commit;
