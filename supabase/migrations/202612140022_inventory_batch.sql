begin;
create function public.adjust_inventory_batch(shop uuid, changes jsonb, reason_text text)
returns integer language plpgsql security definer set search_path='' as $$
declare org uuid; entry record; sp public.store_products; current_balance integer; applied integer := 0;
begin
  select organization_id into org from public.stores where id=shop;
  if org is null or not public.can_access(org,'stock',shop) or not public.has_feature(org,'stock') then
    raise exception 'Sem permissão para ajustar o estoque';
  end if;
  if jsonb_typeof(changes) is distinct from 'array' then raise exception 'Informe os ajustes'; end if;
  if jsonb_array_length(changes) not between 1 and 5000 then raise exception 'Informe entre 1 e 5000 ajustes'; end if;
  if length(trim(coalesce(reason_text,''))) not between 3 and 500 then
    raise exception 'Informe um motivo de 3 a 500 caracteres';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(changes) as x(product uuid, variant uuid, expected integer, quantity integer)
    group by product, variant having count(*)>1
  ) then raise exception 'Existem saldos duplicados'; end if;

  for entry in select * from jsonb_to_recordset(changes)
      as x(product uuid, variant uuid, expected integer, quantity integer)
      order by product,variant loop
    select * into sp from public.store_products where id=entry.product and store_id=shop for update;
    if not found or sp.stock_mode='untracked' or entry.quantity is null or entry.expected is null then
      raise exception 'Item de estoque inválido nesta loja';
    end if;
    if entry.variant is null then
      if exists(select 1 from public.product_variants where product_id=sp.product_id) then
        raise exception 'Informe o saldo de cada variação';
      end if;
      current_balance := sp.stock;
    else
      select sv.stock into current_balance
      from public.store_variants sv join public.product_variants v on v.id=sv.variant_id
      where sv.store_product_id=sp.id and sv.variant_id=entry.variant and v.product_id=sp.product_id
      for update of sv;
      if not found then raise exception 'Variação de estoque inexistente nesta loja'; end if;
    end if;
    if current_balance<>entry.expected then
      raise exception 'O estoque de um dos itens mudou. Atualize a lista e confira os saldos antes de salvar.';
    end if;
    if entry.quantity<>current_balance then
      perform public.adjust_stock(sp.id,entry.variant,entry.quantity-current_balance,reason_text);
      applied := applied + 1;
    end if;
  end loop;
  return applied;
end $$;
revoke all on function public.adjust_inventory_batch(uuid,jsonb,text) from public,anon;
grant execute on function public.adjust_inventory_batch(uuid,jsonb,text) to authenticated;
notify pgrst, 'reload schema';
commit;
