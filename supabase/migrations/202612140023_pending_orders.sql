begin;
-- The UI groups both legacy pre-confirmation states as Pendente.
create or replace function public.change_order(order_ref uuid, next_status text, restore_items uuid[] default '{}') returns void
language plpgsql security definer set search_path='' as $$
declare o public.orders; i public.order_items; sp public.store_products;
begin
 select * into o from public.orders where id=order_ref for update;
 if o.id is null or not public.can_access(o.organization_id,'orders',o.store_id) then raise exception 'Sem permissão'; end if;
 if o.status=next_status then return; end if;
 if o.status in ('completed','cancelled') then raise exception 'Pedido encerrado'; end if;
 if not ((o.status='initiated' and next_status in ('received','confirmed','cancelled')) or (o.status='received' and next_status in ('confirmed','cancelled'))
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
commit;
