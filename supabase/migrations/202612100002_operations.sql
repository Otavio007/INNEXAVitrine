begin;
create function public.save_store(shop uuid, data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare org uuid; lim integer; current_count integer; target uuid;
begin
 org:=(data->>'organization_id')::uuid;
 if not public.can_access(org,'settings',shop) then raise exception 'Sem permissão'; end if;
 perform 1 from public.organizations where id=org for update;
 if shop is null then
 select stores_limit into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=org;
 select count(*) into current_count from public.stores where organization_id=org;
 if current_count>=lim then raise exception 'Limite de lojas atingido'; end if;
 insert into public.stores(organization_id,name,slug,whatsapp,segment) values(org,data->>'name',data->>'slug',data->>'whatsapp',coalesce(data->>'segment','retail')) returning id into target;
 insert into public.store_settings(id,organization_id) values(target,org);
 else
 target:=shop;
 update public.stores set name=data->>'name',slug=data->>'slug',whatsapp=data->>'whatsapp',
 description=coalesce(data->>'description',''),address=coalesce(data->>'address',''),instagram=coalesce(data->>'instagram',''),
 published=coalesce((data->>'published')::boolean,false),locale=coalesce(data->>'locale','pt-BR'),currency=coalesce(data->>'currency','BRL'),
 primary_color=case when public.has_feature(org,'customization') then coalesce(data->>'primary_color','#1765f3') else primary_color end
 where id=shop and organization_id=org;
 if not found then raise exception 'Loja inexistente'; end if;
 end if;
 if data ? 'settings' then
 update public.store_settings set show_prices=coalesce((data->'settings'->>'show_prices')::boolean,true),
 show_stock=coalesce((data->'settings'->>'show_stock')::boolean,false),delivery=coalesce((data->'settings'->>'delivery')::boolean,false),
 pickup=coalesce((data->'settings'->>'pickup')::boolean,true),delivery_fee=coalesce((data->'settings'->>'delivery_fee')::integer,0),
 hours=coalesce(data->'settings'->'hours','{}'),whatsapp_message=coalesce(data->'settings'->>'whatsapp_message','') where id=target;
 end if;
 return target;
end $$;

create function public.save_store_product(shop uuid, item uuid, data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare org uuid; target uuid;
begin
 select organization_id into org from public.stores where id=shop;
 if not public.can_access(org,'products',shop) then raise exception 'Sem permissão'; end if;
 if not exists(select 1 from public.products where id=item and organization_id=org) then raise exception 'Produto inválido'; end if;
 if coalesce(data->>'stock_mode','untracked')<>'untracked' and not public.has_feature(org,'stock') then raise exception 'Plano não permite estoque'; end if;
 insert into public.store_products(organization_id,store_id,product_id,price_cents,sale_price_cents,inquiry,available,published,featured,stock_mode,position)
 values(org,shop,item,(data->>'price_cents')::integer,(data->>'sale_price_cents')::integer,coalesce((data->>'inquiry')::boolean,false),
 coalesce((data->>'available')::boolean,true),coalesce((data->>'published')::boolean,true),coalesce((data->>'featured')::boolean,false),coalesce(data->>'stock_mode','untracked'),coalesce((data->>'position')::integer,0))
 on conflict(store_id,product_id) do update set price_cents=excluded.price_cents,sale_price_cents=excluded.sale_price_cents,
 inquiry=excluded.inquiry,available=excluded.available,published=excluded.published,featured=excluded.featured,stock_mode=excluded.stock_mode,position=excluded.position returning id into target;
 return target;
end $$;

create function public.set_member(org uuid, member_user uuid, allowed text[], shops uuid[], remove_member boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare lim integer;
begin
 perform 1 from public.organizations where id=org and owner_id=auth.uid() for update;
 if not found then raise exception 'Somente o proprietário'; end if;
 if member_user=auth.uid() then raise exception 'Não altere seu próprio acesso'; end if;
 if remove_member then delete from public.organization_members where organization_id=org and user_id=member_user; return; end if;
 if exists(select 1 from unnest(shops) s where not exists(select 1 from public.stores where id=s and organization_id=org)) then raise exception 'Loja inválida'; end if;
 if not allowed <@ array['catalogue','products','orders','stock','settings','reports'] then raise exception 'Permissão inválida'; end if;
 select users_limit into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=org;
 if not exists(select 1 from public.organization_members where organization_id=org and user_id=member_user)
 and (select count(*) from public.organization_members where organization_id=org)>=lim then raise exception 'Limite de usuários'; end if;
 insert into public.organization_members(organization_id,user_id,permissions,store_ids) values(org,member_user,allowed,shops)
 on conflict(organization_id,user_id) do update set permissions=excluded.permissions,store_ids=excluded.store_ids;
end $$;

-- The only anonymous catalogue endpoint: hides internal quantities and private fields.
create function public.public_store(shop_slug text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s public.stores; settings public.store_settings; result jsonb; org uuid;
begin
 select st.* into s from public.stores st join public.organizations o on o.id=st.organization_id where st.slug=shop_slug and st.published and not st.blocked and not o.blocked;
 if s.id is null then return null; end if;
 org:=s.organization_id;
 select * into settings from public.store_settings where id=s.id;
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',p.id,'name',p.name,'description',p.description,'category',coalesce(c.name,''),'sku',p.sku,'unit',p.unit,'minimum',p.minimum_quantity,'leadTime',p.lead_time,
 'images',coalesce((select jsonb_agg(im.path order by im.position) from public.product_images im where im.product_id=p.id),'[]'),
 'price',case when settings.show_prices then sp.price_cents else 0 end,'salePrice',case when settings.show_prices then sp.sale_price_cents else null end,
 'inquiry',sp.inquiry or not settings.show_prices,'available',sp.available,'featured',sp.featured,
 'stockMode',case when sp.stock_mode='block' and public.has_feature(org,'stock') then 'block' else 'untracked' end,
 'stock',case when sp.stock_mode='block' and public.has_feature(org,'stock') then case when settings.show_stock then sp.stock else case when sp.stock>0 then 10000 else 0 end end else 10000 end,
 'variants',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'sku',v.sku,'price',case when settings.show_prices then sv.price_cents else null end,
 'stock',case when sp.stock_mode='block' and settings.show_stock then sv.stock when sp.stock_mode='block' then case when sv.stock>0 then 10000 else 0 end else 10000 end,'available',sv.available))
 from public.product_variants v join public.store_variants sv on sv.variant_id=v.id and sv.store_product_id=sp.id where v.product_id=p.id and public.has_feature(org,'variants')),'[]'),
 'tiers',coalesce((select jsonb_agg(jsonb_build_object('minimum',q.minimum,'price',q.price_cents) order by q.minimum) from public.product_quantity_prices q where q.store_product_id=sp.id and public.has_feature(org,'quantity_prices') and settings.show_prices),'[]'),
 'groups',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'minimum',g.minimum,'maximum',g.maximum,'options',
 coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'price',case when settings.show_prices then a.price_cents else 0 end,'available',a.available)) from public.addon_options a where a.group_id=g.id),'[]')))
 from public.addon_groups g join public.product_addon_groups pg on pg.group_id=g.id where pg.product_id=p.id and public.has_feature(org,'addons')),'[]')
 ) order by sp.position,p.created_at),'[]') into result
 from public.store_products sp join public.products p on p.id=sp.product_id left join public.categories c on c.id=p.category_id
 where sp.store_id=s.id and sp.published and (c.id is null or c.active)
 -- Do not silently sell a product whose required configuration is disabled by its plan.
 and (public.has_feature(org,'variants') or not exists(select 1 from public.product_variants where product_id=p.id))
 and (public.has_feature(org,'addons') or not exists(select 1 from public.product_addon_groups pg join public.addon_groups g on g.id=pg.group_id where pg.product_id=p.id and g.minimum>0));
 return jsonb_build_object('id',s.id,'name',s.name,'slug',s.slug,'description',s.description,'segment',s.segment,'whatsapp',s.whatsapp,
 'address',s.address,'instagram',s.instagram,'logo',s.logo_url,'cover',s.cover_url,'color',case when public.has_feature(org,'customization') then s.primary_color else '#1765f3' end,
 'currency',s.currency,'locale',s.locale,'showStock',settings.show_stock,'hours',settings.hours,'delivery',settings.delivery,'pickup',settings.pickup,
 'deliveryFee',settings.delivery_fee,'seo',settings.seo_enabled,'brand',not public.has_feature(org,'remove_brand'),'products',result);
end $$;

-- Quoting and request creation run atomically against current database prices.
-- Called by the server with service role after request-level rate limiting.
create function public.create_request(shop uuid, key uuid, buyer jsonb, lines jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.stores; cfg public.store_settings; ord public.orders; l jsonb; p public.products; sp public.store_products;
 v public.product_variants; sv public.store_variants; a public.addon_options; g public.addon_groups; ids uuid[]; cnt integer;
 qty integer; price integer; extra integer; item_id uuid; tier integer; existing_qty integer; available_stock integer;
begin
 if auth.role()<>'service_role' then raise exception 'Acesso restrito ao servidor'; end if;
 if jsonb_typeof(lines)<>'array' or jsonb_array_length(lines) not between 1 and 100 then raise exception 'Carrinho inválido'; end if;
 select st.* into s from public.stores st join public.organizations o on o.id=st.organization_id where st.id=shop and st.published and not st.blocked and not o.blocked;
 if s.id is null then raise exception 'Loja indisponível'; end if;
 perform 1 from public.stores where id=shop for update;
 select * into ord from public.orders where store_id=shop and request_key=key;
 if ord.id is not null then return jsonb_build_object('id',ord.id,'reference',ord.reference); end if;
 select * into cfg from public.store_settings where id=shop;
 if (buyer->>'fulfillment'='delivery' and not cfg.delivery) or (buyer->>'fulfillment'='pickup' and not cfg.pickup) then raise exception 'Modalidade indisponível'; end if;
 if buyer->>'fulfillment'='delivery' and length(trim(coalesce(buyer->>'address','')))<5 then raise exception 'Informe o endereço'; end if;
 insert into public.orders(organization_id,store_id,request_key,buyer_name,buyer_note,address,fulfillment,payment_preference,delivery_fee_cents)
 values(s.organization_id,shop,key,left(buyer->>'name',120),left(coalesce(buyer->>'note',''),1000),left(coalesce(buyer->>'address',''),500),buyer->>'fulfillment',left(coalesce(buyer->>'payment',''),80),case when buyer->>'fulfillment'='delivery' then cfg.delivery_fee else 0 end) returning * into ord;
 for l in select value from jsonb_array_elements(lines) loop
 qty:=(l->>'quantity')::integer;
 select * into p from public.products where id=(l->>'productId')::uuid and organization_id=s.organization_id;
 select * into sp from public.store_products where product_id=p.id and store_id=shop and published and available;
 if p.id is null or sp.id is null or qty not between p.minimum_quantity and 10000 then raise exception 'Produto ou quantidade inválida'; end if;
 if p.category_id is not null and not exists(select 1 from public.categories where id=p.category_id and active) then raise exception 'Categoria indisponível'; end if;
 v:=null; sv:=null;
 if exists(select 1 from public.product_variants where product_id=p.id) then
 if not public.has_feature(s.organization_id,'variants') then raise exception 'Produto precisa ser adaptado ao plano'; end if;
 select * into v from public.product_variants where id=(l->>'variantId')::uuid and product_id=p.id;
 select * into sv from public.store_variants where variant_id=v.id and store_product_id=sp.id and available;
 if sv.id is null then raise exception 'Selecione uma variação disponível'; end if;
 elsif nullif(l->>'variantId','') is not null then raise exception 'Variação inválida'; end if;
 available_stock:=case when v.id is null then sp.stock else sv.stock end;
 select coalesce(sum(quantity),0) into existing_qty from public.order_items where order_id=ord.id and product_id=p.id and variant_id is not distinct from v.id;
 if sp.stock_mode='block' and public.has_feature(s.organization_id,'stock') and available_stock<qty+existing_qty then raise exception 'Estoque insuficiente'; end if;
 select coalesce(array_agg(value::uuid),'{}') into ids from jsonb_array_elements_text(coalesce(l->'addonIds','[]'));
 if cardinality(ids)<>(select count(distinct x) from unnest(ids) x) then raise exception 'Adicional duplicado'; end if;
 extra:=0;
 foreach item_id in array ids loop
 select ao.* into a from public.addon_options ao join public.product_addon_groups pg on pg.group_id=ao.group_id where ao.id=item_id and pg.product_id=p.id and ao.available;
 if a.id is null or not public.has_feature(s.organization_id,'addons') then raise exception 'Adicional inválido'; end if;
 extra:=extra+a.price_cents;
 end loop;
 for g in select ag.* from public.addon_groups ag join public.product_addon_groups pg on pg.group_id=ag.id where pg.product_id=p.id loop
 select count(*) into cnt from public.addon_options where group_id=g.id and id=any(ids);
 if cnt<g.minimum or cnt>g.maximum then raise exception 'Confira o grupo %',g.name; end if;
 end loop;
 tier:=null;
 if public.has_feature(s.organization_id,'quantity_prices') then select price_cents into tier from public.product_quantity_prices where store_product_id=sp.id and minimum<=qty order by minimum desc limit 1; end if;
 price:=case when sp.inquiry or not cfg.show_prices then null else coalesce(tier,sv.price_cents,sp.sale_price_cents,sp.price_cents)+extra end;
 insert into public.order_items(organization_id,order_id,product_id,variant_id,name,variant_name,quantity,unit_price_cents,note)
 values(s.organization_id,ord.id,p.id,v.id,p.name,v.name,qty,price,left(coalesce(l->>'note',''),500)) returning id into item_id;
 insert into public.order_item_addons(organization_id,order_item_id,option_id,name,price_cents)
 select s.organization_id,item_id,id,name,price_cents from public.addon_options where id=any(ids);
 end loop;
 update public.orders set subtotal_cents=(select coalesce(sum(quantity*unit_price_cents),0) from public.order_items where order_id=ord.id),
 has_inquiry=exists(select 1 from public.order_items where order_id=ord.id and unit_price_cents is null) where id=ord.id;
 insert into public.analytics_events(organization_id,store_id,event) values(s.organization_id,shop,'request_started');
 return jsonb_build_object('id',ord.id,'reference',ord.reference);
end $$;

create function private.move_stock(sp_id uuid, variant uuid, amount integer, order_ref uuid, reason_text text, enforce_block boolean default true) returns void
language plpgsql security definer set search_path='' as $$
declare sp public.store_products; balance integer;
begin
 select * into sp from public.store_products where id=sp_id for update;
 if sp.stock_mode='untracked' then return; end if;
 if variant is null then balance:=sp.stock+amount;
 if enforce_block and sp.stock_mode='block' and balance<0 then raise exception 'Estoque insuficiente'; end if;
 update public.store_products set stock=balance where id=sp.id;
 else
 select stock+amount into balance from public.store_variants where store_product_id=sp.id and variant_id=variant for update;
 if balance is null then raise exception 'Variação de estoque inexistente'; end if;
 if enforce_block and sp.stock_mode='block' and balance<0 then raise exception 'Estoque insuficiente'; end if;
 update public.store_variants set stock=balance where store_product_id=sp.id and variant_id=variant;
 end if;
 if amount<>0 then insert into public.stock_movements(organization_id,store_product_id,variant_id,order_id,delta,reason,actor_id)
 values(sp.organization_id,sp.id,variant,order_ref,amount,reason_text,auth.uid()); end if;
end $$;

create function public.change_order(order_ref uuid, next_status text, restore_items uuid[] default '{}') returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders; i public.order_items; sp public.store_products;
begin
 select * into o from public.orders where id=order_ref for update;
 if o.id is null or not public.can_access(o.organization_id,'orders',o.store_id) then raise exception 'Sem permissão'; end if;
 if o.status=next_status then return; end if;
 if o.status in ('completed','cancelled') then raise exception 'Pedido encerrado'; end if;
 if not ((o.status='initiated' and next_status in ('received','cancelled')) or (o.status='received' and next_status in ('confirmed','cancelled'))
 or (o.status='confirmed' and next_status in ('preparing','cancelled')) or (o.status='preparing' and next_status in ('ready','cancelled')) or (o.status='ready' and next_status in ('completed','cancelled'))) then raise exception 'Transição inválida'; end if;
 for i in select * from public.order_items where order_id=o.id order by product_id,variant_id loop
 select * into sp from public.store_products where store_id=o.store_id and product_id=i.product_id for update;
 if next_status='confirmed' and sp.stock_mode<>'untracked' and public.has_feature(o.organization_id,'stock') then
 perform private.move_stock(sp.id,i.variant_id,-i.quantity,o.id,'order_confirmed');
 update public.order_items set stock_deducted=i.quantity where id=i.id;
 elsif next_status='cancelled' and i.id=any(restore_items) and i.stock_deducted>i.stock_restored then
 -- Restore based on the original movement, even if stock control was later disabled.
 if i.variant_id is null then update public.store_products set stock=stock+i.stock_deducted-i.stock_restored where id=sp.id;
 else update public.store_variants set stock=stock+i.stock_deducted-i.stock_restored where store_product_id=sp.id and variant_id=i.variant_id; end if;
 insert into public.stock_movements(organization_id,store_product_id,variant_id,order_id,delta,reason,actor_id) values(o.organization_id,sp.id,i.variant_id,o.id,i.stock_deducted-i.stock_restored,'cancel_restore',auth.uid());
 update public.order_items set stock_restored=stock_deducted where id=i.id;
 end if;
 end loop;
 update public.orders set status=next_status,version=version+1,confirmed_at=case when next_status='confirmed' then now() else confirmed_at end where id=o.id;
 insert into public.audit_logs(organization_id,actor_id,action,entity_id,before_data,after_data) values(o.organization_id,auth.uid(),'order_status',o.id,jsonb_build_object('status',o.status),jsonb_build_object('status',next_status,'restored',restore_items));
end $$;

create function public.adjust_stock(shop_product uuid, variant uuid, delta integer, reason_text text) returns void language plpgsql security definer set search_path='' as $$
declare sp public.store_products;
begin
 select * into sp from public.store_products where id=shop_product;
 if not public.can_access(sp.organization_id,'stock',sp.store_id) or not public.has_feature(sp.organization_id,'stock') then raise exception 'Sem permissão'; end if;
 if delta=0 or length(trim(reason_text))<3 then raise exception 'Informe movimento e motivo'; end if;
 perform private.move_stock(sp.id,variant,delta,null,reason_text);
end $$;

-- Narrow reads for store-specific children (do not leak other stores to staff).
drop policy tenant_read on public.order_items;
create policy tenant_read on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and public.can_access(o.organization_id,'read',o.store_id)));
drop policy tenant_read on public.order_item_addons;
create policy tenant_read on public.order_item_addons for select to authenticated using(exists(select 1 from public.order_items i join public.orders o on o.id=i.order_id where i.id=order_item_id and public.can_access(o.organization_id,'read',o.store_id)));
drop policy tenant_read on public.store_variants;
create policy tenant_read on public.store_variants for select to authenticated using(exists(select 1 from public.store_products s where s.id=store_product_id and public.can_access(s.organization_id,'read',s.store_id)));
drop policy tenant_read on public.product_quantity_prices;
create policy tenant_read on public.product_quantity_prices for select to authenticated using(exists(select 1 from public.store_products s where s.id=store_product_id and public.can_access(s.organization_id,'read',s.store_id)));
drop policy tenant_read on public.stock_movements;
create policy tenant_read on public.stock_movements for select to authenticated using(exists(select 1 from public.store_products s where s.id=store_product_id and public.can_access(s.organization_id,'read',s.store_id)));
-- Financial and full audit history is owner/admin only.
do $$ declare tbl text; begin
 foreach tbl in array array['subscriptions','payments','audit_logs'] loop
 execute format('drop policy tenant_read on public.%I',tbl);
 execute format('create policy owner_read on public.%I for select to authenticated using(public.is_platform_admin() or exists(select 1 from public.organizations o where o.id=organization_id and o.owner_id=auth.uid()))',tbl);
 end loop;
end $$;
revoke all on all functions in schema public from public;
grant execute on function public.public_store(text) to anon,authenticated,service_role;
grant execute on function public.is_platform_admin(),public.can_access(uuid,text,uuid),public.has_feature(uuid,text),public.create_organization(text,text,text,text,text),public.save_store(uuid,jsonb),public.save_store_product(uuid,uuid,jsonb),public.set_member(uuid,uuid,text[],uuid[],boolean),public.change_order(uuid,text,uuid[]),public.adjust_stock(uuid,uuid,integer,text) to authenticated;
grant execute on function public.create_request(uuid,uuid,jsonb,jsonb) to service_role;
commit;
