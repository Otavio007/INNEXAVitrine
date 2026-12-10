begin;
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
 perform private.move_stock(sp,variant,(v->>'delta')::integer,null,'variant_adjustment');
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
 return target;
end $$;
commit;
