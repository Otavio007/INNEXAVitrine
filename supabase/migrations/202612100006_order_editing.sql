begin;
create function public.edit_confirmed_order(order_ref uuid,expected_version integer,lines jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders; before_json jsonb; l jsonb; i public.order_items; sp public.store_products; sv public.store_variants;
 p public.products; v public.product_variants; g public.addon_groups; a public.addon_options; ids uuid[]; opt uuid;
 quantity_value integer; unit_price integer; extra integer; tier integer; count_options integer; next_items jsonb:='[]';
 movement record; item uuid; tracked integer;
begin
 select * into o from public.orders where id=order_ref for update;
 if o.id is null or not public.can_access(o.organization_id,'orders',o.store_id) then raise exception 'Sem permissão'; end if;
 if o.status not in ('confirmed','preparing','ready') then raise exception 'Somente pedidos confirmados em andamento'; end if;
 if o.version<>expected_version then raise exception 'O pedido mudou. Atualize antes de editar.'; end if;
 if jsonb_typeof(lines)<>'array' or jsonb_array_length(lines) not between 1 and 100 then raise exception 'Itens inválidos'; end if;
 select jsonb_agg(to_jsonb(oi)) into before_json from public.order_items oi where order_id=o.id;
 -- Validate and quote every replacement item before touching the original order.
 for l in select value from jsonb_array_elements(lines) loop
 quantity_value:=(l->>'quantity')::integer;
 select * into p from public.products where id=(l->>'productId')::uuid and organization_id=o.organization_id;
 select * into sp from public.store_products where product_id=p.id and store_id=o.store_id and available;
 if sp.id is null or quantity_value not between p.minimum_quantity and 10000 then raise exception 'Produto ou quantidade inválida'; end if;
 v:=null;sv:=null;
 if exists(select 1 from public.product_variants where product_id=p.id) then
 if not public.has_feature(o.organization_id,'variants') then raise exception 'Plano incompatível com variações'; end if;
 select * into v from public.product_variants where id=(l->>'variantId')::uuid and product_id=p.id;
 select * into sv from public.store_variants where store_product_id=sp.id and variant_id=v.id and available;
 if sv.id is null then raise exception 'Variação inválida'; end if;
 elsif nullif(l->>'variantId','') is not null then raise exception 'Variação inválida'; end if;
 select coalesce(array_agg(value::uuid),'{}') into ids from jsonb_array_elements_text(coalesce(l->'addonIds','[]'));
 if cardinality(ids)<>(select count(distinct x) from unnest(ids) x) then raise exception 'Opção duplicada'; end if;
 extra:=0;
 foreach opt in array ids loop
 select ao.* into a from public.addon_options ao join public.product_addon_groups pg on pg.group_id=ao.group_id where ao.id=opt and pg.product_id=p.id and ao.available;
 if a.id is null or not public.has_feature(o.organization_id,'addons') then raise exception 'Adicional inválido'; end if;
 extra:=extra+a.price_cents;
 end loop;
 for g in select ag.* from public.addon_groups ag join public.product_addon_groups pg on pg.group_id=ag.id where pg.product_id=p.id loop
 select count(*) into count_options from public.addon_options where group_id=g.id and id=any(ids);
 if count_options<g.minimum or count_options>g.maximum then raise exception 'Confira o grupo %',g.name; end if;
 end loop;
 tier:=null;
 if public.has_feature(o.organization_id,'quantity_prices') then select price_cents into tier from public.product_quantity_prices where store_product_id=sp.id and minimum<=quantity_value order by minimum desc limit 1; end if;
 unit_price:=case when sp.inquiry then null else coalesce(tier,sv.price_cents,sp.sale_price_cents,sp.price_cents)+extra end;
 tracked:=case when sp.stock_mode<>'untracked' and public.has_feature(o.organization_id,'stock') then quantity_value else 0 end;
 next_items:=next_items||jsonb_build_array(jsonb_build_object('product',p.id,'variant',v.id,'name',p.name,'variant_name',v.name,'quantity',quantity_value,'price',unit_price,'note',left(coalesce(l->>'note',''),500),'addons',to_jsonb(ids),'tracked',tracked));
 end loop;
 -- Lock inventory rows in deterministic order. Apply only the aggregate difference.
 for movement in
 with old_amount as (select product_id,variant_id,sum(stock_deducted-stock_restored)::integer qty from public.order_items where order_id=o.id group by product_id,variant_id),
 new_amount as (select (x->>'product')::uuid product_id,(x->>'variant')::uuid variant_id,sum((x->>'tracked')::integer)::integer qty from jsonb_array_elements(next_items) x group by 1,2)
 select coalesce(oldq.product_id,newq.product_id) product_id,coalesce(oldq.variant_id,newq.variant_id) variant_id,coalesce(oldq.qty,0)-coalesce(newq.qty,0) delta
 from old_amount oldq full join new_amount newq on oldq.product_id=newq.product_id and oldq.variant_id is not distinct from newq.variant_id
 order by 1,2
 loop
 select * into sp from public.store_products where store_id=o.store_id and product_id=movement.product_id for update;
 if movement.delta<>0 then
 if movement.variant_id is null then
 if sp.stock_mode='block' and sp.stock+movement.delta<0 then raise exception 'Estoque insuficiente'; end if;
 update public.store_products set stock=stock+movement.delta where id=sp.id;
 else
 select * into sv from public.store_variants where store_product_id=sp.id and variant_id=movement.variant_id for update;
 if sp.stock_mode='block' and sv.stock+movement.delta<0 then raise exception 'Estoque insuficiente'; end if;
 update public.store_variants set stock=stock+movement.delta where id=sv.id;
 end if;
 insert into public.stock_movements(organization_id,store_product_id,variant_id,order_id,delta,reason,actor_id)
 values(o.organization_id,sp.id,movement.variant_id,o.id,movement.delta,'order_edit',auth.uid());
 end if;
 end loop;
 delete from public.order_items where order_id=o.id;
 for l in select value from jsonb_array_elements(next_items) loop
 insert into public.order_items(organization_id,order_id,product_id,variant_id,name,variant_name,quantity,unit_price_cents,note,stock_deducted)
 values(o.organization_id,o.id,(l->>'product')::uuid,(l->>'variant')::uuid,l->>'name',l->>'variant_name',(l->>'quantity')::integer,(l->>'price')::integer,l->>'note',(l->>'tracked')::integer) returning id into item;
 insert into public.order_item_addons(organization_id,order_item_id,option_id,name,price_cents)
 select o.organization_id,item,id,name,price_cents from public.addon_options where id in(select value::uuid from jsonb_array_elements_text(l->'addons'));
 end loop;
 update public.orders set subtotal_cents=(select coalesce(sum(quantity*unit_price_cents),0) from public.order_items where order_id=o.id),
 has_inquiry=exists(select 1 from public.order_items where order_id=o.id and unit_price_cents is null),version=version+1 where id=o.id;
 insert into public.audit_logs(organization_id,actor_id,action,entity_id,before_data,after_data)
 values(o.organization_id,auth.uid(),'order_edit',o.id,before_json,(select jsonb_agg(to_jsonb(oi)) from public.order_items oi where order_id=o.id));
end $$;
revoke all on function public.edit_confirmed_order(uuid,integer,jsonb) from public;
grant execute on function public.edit_confirmed_order(uuid,integer,jsonb) to authenticated;
-- Explicit privileges: RLS still controls all client operations.
grant select,insert,update,delete on all tables in schema public to authenticated;
grant select on public.plans,public.plan_features to anon;
grant all on all tables in schema public to service_role;
grant usage on schema private to service_role;
grant all on all tables in schema private to service_role;
-- Images can only be registered through the verified upload endpoint.
drop policy catalogue_write on public.product_images;
commit;
