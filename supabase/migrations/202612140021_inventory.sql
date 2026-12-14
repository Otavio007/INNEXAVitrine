begin;
alter table public.stock_movements add column balance_before integer, add column balance_after integer;
create index stock_movements_inventory_idx on public.stock_movements (store_product_id, created_at desc, id desc);
drop policy tenant_read on public.stock_movements;
create policy tenant_read on public.stock_movements for select to authenticated using (
  exists(select 1 from public.store_products sp where sp.id=store_product_id
    and public.can_access(sp.organization_id,'stock',sp.store_id)
    and public.has_feature(sp.organization_id,'stock'))
);
create index orders_inventory_sales_idx on public.orders (store_id, confirmed_at) where status <> 'cancelled' and confirmed_at is not null;

-- Each movement is inserted after its balance is updated in the same transaction.
create function private.capture_stock_balance() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.variant_id is null then
    select stock into strict new.balance_after from public.store_products where id=new.store_product_id;
  else
    select stock into strict new.balance_after from public.store_variants
    where store_product_id=new.store_product_id and variant_id=new.variant_id;
  end if;
  new.created_at := clock_timestamp();
  new.balance_before := new.balance_after - new.delta;
  return new;
end $$;
create trigger capture_stock_balance before insert on public.stock_movements
  for each row execute function private.capture_stock_balance();

create or replace function public.adjust_stock(shop_product uuid, variant uuid, delta integer, reason_text text)
returns void language plpgsql security definer set search_path='' as $$
declare sp public.store_products;
begin
  select * into sp from public.store_products where id=shop_product for update;
  if sp.id is null or not public.can_access(sp.organization_id,'stock',sp.store_id)
    or not public.has_feature(sp.organization_id,'stock') then raise exception 'Sem permissão'; end if;
  if sp.stock_mode='untracked' then raise exception 'Produto sem controle de estoque'; end if;
  if delta is null or delta=0 or length(trim(coalesce(reason_text,''))) not between 3 and 500 then
    raise exception 'Informe um movimento e um motivo de 3 a 500 caracteres';
  end if;
  if variant is null and exists(select 1 from public.product_variants where product_id=sp.product_id) then
    raise exception 'Selecione a variação para ajustar o estoque';
  end if;
  if variant is not null and not exists(
    select 1 from public.product_variants v join public.store_variants sv on sv.variant_id=v.id
    where v.id=variant and v.product_id=sp.product_id and sv.store_product_id=sp.id
  ) then raise exception 'Variação de estoque inexistente nesta loja'; end if;
  perform private.move_stock(sp.id,variant,delta,null,trim(reason_text));
end $$;

create function public.store_inventory(shop uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare org uuid; can_adjust boolean; can_report boolean; can_view boolean;
begin
  select organization_id into org from public.stores where id=shop;
  if org is null or not public.can_access(org,'read',shop) then raise exception 'Sem permissão'; end if;
  can_adjust := public.can_access(org,'stock',shop) and public.has_feature(org,'stock');
  can_report := public.can_access(org,'reports',shop) and public.has_feature(org,'statistics');
  can_view := can_adjust or (can_report and public.has_feature(org,'stock'));
  return jsonb_build_object('can_adjust',can_adjust,'can_report',can_report,'can_view',can_view,'products',
    case when can_view then (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') from (
        select sp.id,p.name,p.sku,sp.low_stock,sp.stock_mode,
          case when sp.stock_mode<>'untracked' and not exists(
            select 1 from public.product_variants where product_id=p.id
          ) then sp.stock end as stock,
          (select coalesce(jsonb_agg(jsonb_build_object(
            'id',v.id,'name',v.name,'sku',v.sku,'linked',sv.id is not null,
            'stock',case when sp.stock_mode<>'untracked' then sv.stock end
          ) order by v.name,v.id),'[]')
          from public.product_variants v left join public.store_variants sv
            on sv.variant_id=v.id and sv.store_product_id=sp.id
          where v.product_id=p.id) as variants
        from public.store_products sp join public.products p on p.id=sp.product_id
        where sp.store_id=shop
      ) x
    ) else '[]'::jsonb end);
end $$;

create function public.store_inventory_sales(shop uuid, period_start timestamptz, period_end timestamptz)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare org uuid;
begin
  select organization_id into org from public.stores where id=shop;
  if org is null or not public.can_access(org,'reports',shop) or not public.has_feature(org,'statistics') then
    raise exception 'Relatórios exigem permissão e plano compatível';
  end if;
  if period_start is null or period_end is null or period_end <= period_start
    or period_end-period_start > interval '366 days' then raise exception 'Período inválido'; end if;
  return (
    with quantities as (
      select i.product_id, i.variant_id, coalesce(p.name,max(i.name)) name,
        coalesce(v.name,max(i.variant_name)) variant_name, sum(i.quantity) units
      from public.orders o join public.order_items i on i.order_id=o.id
      left join public.products p on p.id=i.product_id
      left join public.product_variants v on v.id=i.variant_id
      where o.store_id=shop and o.status<>'cancelled'
        and o.confirmed_at>=period_start and o.confirmed_at<period_end
      group by i.product_id,i.variant_id,p.name,v.name
    ),
    ranked as (
      select product_id,max(name) name,sum(units) units,
        coalesce(jsonb_agg(jsonb_build_object('id',variant_id,'name',variant_name,'units',units)
          order by units desc,variant_name,variant_id) filter (where variant_id is not null),'[]') variants
      from quantities group by product_id order by units desc,name,product_id limit 20
    )
    select coalesce(jsonb_agg(to_jsonb(r) order by r.units desc,r.name,r.product_id),'[]') from ranked r
  );
end $$;

create function public.inventory_history(shop_product uuid, selected_variant uuid, manual_only boolean,
  before_time timestamptz default null, before_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare sp public.store_products;
begin
  select * into sp from public.store_products where id=shop_product;
  if sp.id is null or not public.can_access(sp.organization_id,'stock',sp.store_id)
    or not public.has_feature(sp.organization_id,'stock') then raise exception 'Sem permissão'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id desc),'[]') from (
    select m.id,m.created_at,m.delta,m.reason,m.balance_before,m.balance_after,
      nullif(pr.full_name,'') actor, o.reference order_reference, v.name variant_name
    from public.stock_movements m
    left join public.profiles pr on pr.id=m.actor_id
    left join public.orders o on o.id=m.order_id
    left join public.product_variants v on v.id=m.variant_id
    where m.store_product_id=sp.id
      and (selected_variant is null or m.variant_id=selected_variant)
      and (not manual_only or m.order_id is null)
      and (before_time is null or (m.created_at,m.id)<(before_time,before_id))
    order by m.created_at desc,m.id desc limit 31
  ) x);
end $$;

revoke all on function public.store_inventory(uuid),
  public.store_inventory_sales(uuid,timestamptz,timestamptz),
  public.inventory_history(uuid,uuid,boolean,timestamptz,uuid) from public,anon;
grant execute on function public.store_inventory(uuid),
  public.store_inventory_sales(uuid,timestamptz,timestamptz),
  public.inventory_history(uuid,uuid,boolean,timestamptz,uuid) to authenticated;

create or replace function public.store_report(shop uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare org uuid;
begin
 select organization_id into org from public.stores where id=shop;
 if not public.can_access(org,'reports',shop) or not public.has_feature(org,'statistics') then raise exception 'Relatórios exigem permissão e plano compatível'; end if;
 return jsonb_build_object('views',(select count(*) from public.analytics_events where store_id=shop and event='store_view'),
 'requests',(select count(*) from public.orders where store_id=shop),
 'confirmed',(select count(*) from public.orders where store_id=shop and confirmed_at is not null and status<>'cancelled'),
 'top_products',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (select p.name,count(*) views from public.analytics_events e join public.products p on p.id=e.product_id where e.store_id=shop and e.event='product_view' group by p.id,p.name order by views desc limit 10) x),

 'low_stock',(select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') from (
   select sp.id,p.name,sp.stock,sp.low_stock,null::text variant_name
   from public.store_products sp join public.products p on p.id=sp.product_id
   where sp.store_id=shop and sp.stock_mode<>'untracked' and sp.stock<=sp.low_stock
     and not exists(select 1 from public.product_variants where product_id=p.id)
   union all
   select sv.id,p.name,sv.stock,sp.low_stock,v.name variant_name
   from public.store_products sp join public.products p on p.id=sp.product_id
   join public.store_variants sv on sv.store_product_id=sp.id
   join public.product_variants v on v.id=sv.variant_id and v.product_id=p.id
   where sp.store_id=shop and sp.stock_mode<>'untracked' and sv.stock<=sp.low_stock
 ) x),
 'advanced',case when public.has_feature(org,'advanced_reports') then jsonb_build_object('completed_value_cents',(select coalesce(sum(subtotal_cents+delivery_fee_cents),0) from public.orders where store_id=shop and status='completed' and not has_inquiry),
 'by_status',(select jsonb_object_agg(status,n) from(select status,count(*) n from public.orders where store_id=shop group by status)x)) else null end);
end $$;

create or replace function public.save_catalogue_product(org uuid,shop uuid,item uuid,data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; category uuid; sp uuid; v jsonb; g jsonb; a jsonb; tier jsonb; variant uuid; chosen_group uuid; option_id uuid; variant_price integer; current_product public.products; image_id uuid; image_position integer:=0;
begin
 if not public.can_access(org,'products',shop) then raise exception 'Sem permissão para esta loja'; end if;
 if not exists(select 1 from public.stores where id=shop and organization_id=org) then raise exception 'Loja inválida'; end if;
 if public.can_access(org,'catalogue') then
 if length(trim(coalesce(data->>'category','')))>0 then
 select id into category from public.categories where organization_id=org and name=data->>'category' limit 1;
 if category is null then insert into public.categories(organization_id,name) values(org,data->>'category') returning id into category; end if;
 end if;
 if item is null then
 insert into public.products(organization_id,name,description,category_id,sku,unit,minimum_quantity,lead_time) values(org,data->>'name',coalesce(data->>'description',''),category,coalesce(data->>'sku',''),coalesce(data->>'unit','un'),(data->>'minimum_quantity')::integer,coalesce(data->>'lead_time','')) returning id into target;
 else
 update public.products set name=data->>'name',description=coalesce(data->>'description',''),category_id=category,sku=coalesce(data->>'sku',''),unit=coalesce(data->>'unit','un'),minimum_quantity=(data->>'minimum_quantity')::integer,lead_time=coalesce(data->>'lead_time','') where id=item and organization_id=org returning id into target;
 if target is null then raise exception 'Produto inválido'; end if;
 end if;
 else
 if item is null then raise exception 'Sem permissão de cadastro compartilhado'; end if;
 select * into current_product from public.products where id=item and organization_id=org;
 if current_product.id is null then raise exception 'Produto inválido'; end if;
 if current_product.name is distinct from data->>'name' or current_product.description is distinct from data->>'description' then raise exception 'Sem permissão de cadastro compartilhado'; end if;
 target:=item;
 end if;
 sp:=public.save_store_product(shop,target,data);
 if data ? 'low_stock' then
   if not public.can_access(org,'stock',shop) or not public.has_feature(org,'stock') then
     raise exception 'Sem permissão de estoque';
   end if;
   if (data->>'low_stock') is null or (data->>'low_stock') !~ '^[0-9]+$' then
     raise exception 'Informe um limite de estoque baixo válido';
   end if;
   update public.store_products set low_stock=(data->>'low_stock')::integer where id=sp;
 end if;
 if public.can_access(org,'catalogue') then
 for v in select value from jsonb_array_elements(coalesce(data->'variants','[]')) loop
 if not public.has_feature(org,'variants') then raise exception 'Variações exigem plano compatível'; end if;
 variant:=nullif(v->>'id','')::uuid;
 if variant is null then insert into public.product_variants(organization_id,product_id,name,sku) values(org,target,v->>'name',coalesce(v->>'sku','')) returning id into variant;
 else update public.product_variants set name=v->>'name',sku=coalesce(v->>'sku','') where id=variant and product_id=target and organization_id=org; if not found then raise exception 'Variação inválida'; end if; end if;
 variant_price:=case when nullif(v->>'price','') is not null then round(replace(v->>'price',',','.')::numeric*100)::integer end;
 insert into public.store_variants(organization_id,store_product_id,variant_id,price_cents,available) values(org,sp,variant,variant_price,coalesce((v->>'available')::boolean,true))
 on conflict(store_product_id,variant_id) do update set price_cents=excluded.price_cents,available=excluded.available;
 if coalesce(nullif(v->>'delta','')::integer,0)<>0 then
 if not public.can_access(org,'stock',shop) or not public.has_feature(org,'stock') then raise exception 'Sem permissão de estoque'; end if;
 perform public.adjust_stock(sp,variant,(v->>'delta')::integer,v->>'stock_reason');
 end if;
 end loop;
 if data ? 'removed_group_ids' then
 delete from public.product_addon_groups where product_id=target and organization_id=org and group_id in (select value::uuid from jsonb_array_elements_text(data->'removed_group_ids'));
 end if;
 if data ? 'image_order' then
 if jsonb_typeof(data->'image_order')<>'array' or jsonb_array_length(data->'image_order')<>(select count(*) from public.product_images where product_id=target) or (select count(distinct value) from jsonb_array_elements_text(data->'image_order'))<>jsonb_array_length(data->'image_order') then raise exception 'A lista de fotos mudou. Reabra o produto.'; end if;
 for image_id in select value::uuid from jsonb_array_elements_text(data->'image_order') loop
 update public.product_images set position=image_position where id=image_id and product_id=target and organization_id=org;
 if not found then raise exception 'Foto inválida'; end if;
 image_position:=image_position+1;
 end loop;
 end if;
 for g in select value from jsonb_array_elements(coalesce(data->'groups','[]')) loop
 if not public.has_feature(org,'addons') then raise exception 'Adicionais exigem plano compatível'; end if;
 chosen_group:=nullif(g->>'id','')::uuid;
 if chosen_group is null then insert into public.addon_groups(organization_id,name,minimum,maximum) values(org,g->>'name',(g->>'minimum')::integer,(g->>'maximum')::integer) returning id into chosen_group;
 else update public.addon_groups set name=g->>'name',minimum=(g->>'minimum')::integer,maximum=(g->>'maximum')::integer where id=chosen_group and organization_id=org; if not found then raise exception 'Grupo inválido'; end if; end if;
 insert into public.product_addon_groups(organization_id,product_id,group_id) values(org,target,chosen_group) on conflict(product_id,group_id) do nothing;
 for a in select value from jsonb_array_elements(g->'options') loop
 option_id:=nullif(a->>'id','')::uuid;
 if option_id is null then insert into public.addon_options(organization_id,group_id,name,price_cents,available) values(org,chosen_group,a->>'name',(a->>'price_cents')::integer,coalesce((a->>'available')::boolean,true));
 else update public.addon_options ao set name=a->>'name',price_cents=(a->>'price_cents')::integer,available=coalesce((a->>'available')::boolean,true) where ao.id=option_id and ao.group_id=chosen_group and ao.organization_id=org; end if;
 end loop;
 end loop;
 end if;
 if data ? 'tiers' and (jsonb_array_length(data->'tiers')>0 or coalesce((data->>'clear_tiers')::boolean,false)) then
 if not public.has_feature(org,'quantity_prices') then raise exception 'Preços por quantidade exigem Business'; end if;
 delete from public.product_quantity_prices where store_product_id=sp;
 for tier in select value from jsonb_array_elements(data->'tiers') loop
 insert into public.product_quantity_prices(organization_id,store_product_id,minimum,price_cents) values(org,sp,(tier->>'minimum')::integer,(tier->>'price_cents')::integer);
 end loop;
 end if;
 if coalesce(nullif(data->>'stock_delta','')::integer,0)<>0 then
 perform public.adjust_stock(sp,null,(data->>'stock_delta')::integer,data->>'stock_reason');
 end if;
 return target;
end $$;

commit;
