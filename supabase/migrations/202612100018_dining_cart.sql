begin;
alter table public.store_settings add column cart_enabled boolean not null default true;
alter table public.orders drop constraint orders_fulfillment_check;
alter table public.orders add constraint orders_fulfillment_check check(fulfillment in ('pickup','delivery','dine_in'));
alter table public.orders add column buyer_cpf text check(buyer_cpf is null or buyer_cpf ~ '^[0-9]{11}$');
alter table public.orders add column table_number integer check(table_number between 1 and 9999);
create index dining_open_orders on public.orders(store_id,buyer_cpf,table_number) where fulfillment='dine_in' and status not in ('completed','cancelled');
create function private.valid_cpf(cpf text) returns boolean language plpgsql immutable set search_path='' as $$
declare digit integer; i integer; total integer; check_digit integer;
begin
 if cpf is null or cpf !~ '^[0-9]{11}$' or cpf ~ '^([0-9])\1{10}$' then return false; end if;
 for digit in 9..10 loop
 total:=0;
 for i in 1..digit loop total:=total+substr(cpf,i,1)::integer*(digit+2-i); end loop;
 check_digit:=(total*10)%11; if check_digit=10 then check_digit:=0; end if;
 if substr(cpf,digit+1,1)::integer<>check_digit then return false; end if;
 end loop;
 return true;
end $$;
-- Keep the existing transactional pricing, stock and idempotency implementation private.
alter function public.create_request(uuid,uuid,jsonb,jsonb) set schema private;
revoke all on function private.create_request(uuid,uuid,jsonb,jsonb) from public,anon,authenticated,service_role;
create function public.create_request(shop uuid,key uuid,buyer jsonb,lines jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare store public.stores; cfg public.store_settings; result jsonb; cpf text; mesa text; existing public.orders;
begin
 if auth.role()<>'service_role' then raise exception 'Acesso restrito ao servidor'; end if;
 select st.* into store from public.stores st join public.organizations o on o.id=st.organization_id where st.id=shop and st.published and not st.blocked and not o.blocked and o.deactivated_at is null for update of st;
 if store.id is null then raise exception 'Loja indisponível'; end if;
 select * into cfg from public.store_settings where id=shop;
 if not cfg.cart_enabled then raise exception 'Esta vitrine é somente para consulta'; end if;
 if length(trim(coalesce(buyer->>'name','')))=0 then raise exception 'Informe seu nome'; end if;
 select * into existing from public.orders where store_id=shop and request_key=key;
 if existing.id is not null then return jsonb_build_object('id',existing.id,'reference',existing.reference); end if;
 if store.segment='food' then
 cpf:=regexp_replace(coalesce(buyer->>'cpf',''),'[^0-9]','','g'); mesa:=trim(coalesce(buyer->>'tableNumber',''));
 if not private.valid_cpf(cpf) then raise exception 'Informe um CPF válido'; end if;
 if mesa !~ '^[1-9][0-9]{0,3}$' then raise exception 'Informe o número da mesa (1 a 9999)'; end if;
 buyer:=buyer||jsonb_build_object('fulfillment','dine_in','address','','payment','');
 elsif coalesce(buyer->>'fulfillment','') not in ('pickup','delivery') then raise exception 'Modalidade inválida';
 end if;
 result:=private.create_request(shop,key,buyer,lines);
 if store.segment='food' then update public.orders set buyer_cpf=cpf,table_number=mesa::integer where id=(result->>'id')::uuid; end if;
 return result;
end $$;
revoke all on function public.create_request(uuid,uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.create_request(uuid,uuid,jsonb,jsonb) to service_role;
create function public.dining_bills(shop uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.can_access((select organization_id from public.stores where id=shop),'orders',shop) then raise exception 'Sem permissão para pedidos'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(bill) order by bill.table_number,bill.customer_name),'[]') from (
 select md5(buyer_cpf||':'||table_number::text) as key,table_number,max(buyer_name) as customer_name,
 '***.***.'||substr(buyer_cpf,7,3)||'-'||substr(buyer_cpf,10,2) as masked_cpf,
 sum(subtotal_cents) as total_cents,bool_or(has_inquiry) as has_inquiry,count(*) as order_count,
 jsonb_agg(reference order by created_at) as references
 from public.orders where store_id=shop and fulfillment='dine_in' and buyer_cpf is not null and status not in ('completed','cancelled')
 group by buyer_cpf,table_number) bill);
end $$;
revoke all on function public.dining_bills(uuid) from public,anon;
grant execute on function public.dining_bills(uuid) to authenticated;
do $migration$
declare definition text;
begin
 definition:=pg_get_functiondef('public.save_store(uuid,jsonb)'::regprocedure);
 definition:=replace(definition,'return target;',$patch$if data->'settings' ? 'cart_enabled' then
 update public.store_settings set cart_enabled=(data->'settings'->>'cart_enabled')::boolean where id=target;
 end if;
 return target;$patch$);
 execute definition;
 definition:=pg_get_functiondef('public.public_store(text)'::regprocedure);
 definition:=replace(definition,'return result;',$patch$return result||jsonb_build_object('cartEnabled',(select cart_enabled from public.store_settings where id=(result->>'id')::uuid));$patch$);
 execute definition;
end $migration$;
commit;
