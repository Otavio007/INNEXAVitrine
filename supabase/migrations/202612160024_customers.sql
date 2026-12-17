begin;
alter table public.orders add column buyer_cpf_masked text generated always as
 (case when buyer_cpf is not null then '***.***.'||substr(buyer_cpf,7,3)||'-'||substr(buyer_cpf,10,2) end) stored,
 add column buyer_phone text, add column name_removed boolean not null default false;
alter table public.store_settings add column phone_required boolean not null default false;

-- Replace table-wide access before granting the public order projection.
revoke select on public.orders from public,anon,authenticated;
revoke select (buyer_cpf) on public.orders from public,anon,authenticated;
grant select (id,organization_id,store_id,reference,status,buyer_name,buyer_note,address,
 fulfillment,payment_preference,subtotal_cents,delivery_fee_cents,has_inquiry,version,
 confirmed_at,created_at,closed_at,buyer_cpf_masked,table_number,buyer_phone) on public.orders to authenticated;
grant select on public.orders to service_role;
drop policy tenant_read on public.orders;
drop policy tenant_read on public.order_items;
drop policy tenant_read on public.order_item_addons;
create policy tenant_read on public.orders for select to authenticated
 using(public.can_access(organization_id,'orders',store_id));
create policy tenant_read on public.order_items for select to authenticated
 using(exists(select 1 from public.orders o where o.id=order_id and public.can_access(o.organization_id,'orders',o.store_id)));
create policy tenant_read on public.order_item_addons for select to authenticated
 using(exists(select 1 from public.order_items i join public.orders o on o.id=i.order_id
 where i.id=order_item_id and public.can_access(o.organization_id,'orders',o.store_id)));

create table private.customers(
 id uuid primary key default gen_random_uuid(),org uuid not null references public.organizations on delete cascade,
 phone text not null, display_name text not null check(length(trim(display_name)) between 1 and 120),
 last_request timestamptz not null, review_at timestamptz,review_reason text, reviewed_at timestamptz,
 unique(org,phone));
create table private.customer_settings(
 org uuid primary key references public.organizations on delete cascade,
 downgraded_at timestamptz,name_reviewed_at timestamptz);
create index orders_by_contact on public.orders(organization_id,buyer_phone,created_at) where buyer_phone is not null;
create function private.contact_request() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.buyer_phone is not null and exists(select 1 from public.organizations where id=new.organization_id and plan_id in ('pro','business')) then
 insert into private.customers(org,phone,display_name,last_request) values(new.organization_id,new.buyer_phone,new.buyer_name,new.created_at)
 on conflict(org,phone) do update set last_request=greatest(customers.last_request,excluded.last_request),review_at=null,review_reason=null,reviewed_at=null;
 end if;
 return new;
end $$;
create trigger contact_request after insert or update of buyer_phone on public.orders for each row execute function private.contact_request();

create function private.customer_plan() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.plan_id=new.plan_id then return new; end if;
 insert into private.customer_settings(org,downgraded_at) values(new.id,case when new.plan_id='free' then now() end)
 on conflict(org) do update set downgraded_at=excluded.downgraded_at;
 if new.plan_id in ('pro','business') and old.plan_id='free' then
 insert into private.customers(org,phone,display_name,last_request)
 select distinct on (buyer_phone) new.id,buyer_phone,buyer_name,max(created_at) over(partition by buyer_phone)
 from public.orders where organization_id=new.id and buyer_phone is not null
 order by buyer_phone,created_at,id
 on conflict(org,phone) do update set last_request=excluded.last_request,review_at=null,reviewed_at=null,review_reason=null
 where excluded.last_request>customers.last_request;
 end if;
 return new;
end $$;
create trigger customer_plan after update of plan_id on public.organizations for each row execute function private.customer_plan();

-- Reuse the existing request transaction, pricing and idempotency branches.
do $migration$
declare def text;
begin
 def:=pg_get_functiondef('public.create_request(uuid,uuid,jsonb,jsonb)'::regprocedure);
 def:=replace(def,'existing public.orders;', 'existing public.orders; phone text;');
 def:=replace(def,'result:=private.create_request(shop,key,buyer,lines);',$patch$
 phone:=nullif(regexp_replace(coalesce(buyer->>'phone',''),'[^0-9]','','g'),'');
 if cfg.phone_required and phone is null then raise exception 'Informe o telefone'; end if;
 if phone is not null and phone !~ '^[1-9][0-9]{9,14}$' then raise exception 'Telefone inválido'; end if;
 result:=private.create_request(shop,key,buyer,lines);
 if phone is not null then update public.orders set buyer_phone=phone where id=(result->>'id')::uuid; end if;
 $patch$);
 if position('cfg.phone_required' in def)=0 then raise exception 'create_request incompatível'; end if;
 execute def;
 def:=pg_get_functiondef('public.save_store(uuid,jsonb)'::regprocedure);
 def:=replace(def,'return target;',$patch$if data->'settings' ? 'phone_required' then
 update public.store_settings set phone_required=(data->'settings'->>'phone_required')::boolean where id=target;
 end if; return target;$patch$);
 execute def;
 def:=pg_get_functiondef('public.public_store(text)'::regprocedure);
 def:=replace(def,'''cartEnabled'',','''phoneRequired'',(select phone_required from public.store_settings where id=(result->>''id'')::uuid),''cartEnabled'',');
 execute def;
 def:=pg_get_functiondef('public.set_member(uuid,uuid,text[],uuid[],boolean)'::regprocedure);
 execute replace(def,'''settings'',''reports'']','''settings'',''reports'',''customers'',''customers_edit'']');
end $migration$;

create function public.customer_list(company uuid,detail uuid default null) returns jsonb language sql stable security definer set search_path='' as $$
 with visible as (
 select c.id cid,c.display_name,c.phone,c.review_at,c.last_request,o.id,o.reference,o.status,o.store_id,
 o.created_at,o.subtotal_cents+o.delivery_fee_cents amount,o.status in ('confirmed','preparing','ready','completed') sold,
 s.name shop,s.currency,g.plan_id,g.owner_id=auth.uid() as owner
 from private.customers c join public.organizations g on g.id=c.org
 join public.orders o on o.organization_id=c.org and o.buyer_phone=c.phone
 join public.stores s on s.id=o.store_id
 where c.org=company and g.plan_id in ('pro','business') and (detail is null or c.id=detail)
 and public.can_access(company,'customers',o.store_id)
 ), totals as (
 select cid,display_name,phone,currency,case when owner then review_at end review_at,
 count(*) filter(where sold) purchases,coalesce(sum(amount) filter(where sold),0) total,
 min(created_at) filter(where sold) first_sale,max(created_at) filter(where sold) last_sale,
 case when detail is not null then jsonb_agg(jsonb_build_object('reference',reference,'shop',shop,'status',status,'date',created_at,'amount',amount) order by created_at desc)
 filter(where public.can_access(company,'orders',store_id)) end history,
 case when detail is not null and plan_id='business' then
 (select jsonb_agg(to_jsonb(p)) from (select i.name,sum(i.quantity) quantity from visible v join public.order_items i on i.order_id=v.id where v.sold and v.cid=detail and v.currency=a.currency group by i.name order by sum(i.quantity) desc,i.name limit 5)p) end favorites
 from visible a group by cid,display_name,phone,currency,owner,review_at,plan_id
 ) select coalesce(jsonb_agg(to_jsonb(t) order by total desc,display_name),'[]') from totals t;
$$;
create function public.customer_action(company uuid,contact uuid,action text,value text default '') returns void
language plpgsql security definer set search_path='' as $$
declare c private.customers; owner boolean;
begin
 select owner_id=auth.uid() into owner from public.organizations where id=company and deactivated_at is null;
 if not public.can_access(company,'read',null) then raise exception 'Sem acesso'; end if;
 if action='names' and owner then
 insert into private.customer_settings(org,name_reviewed_at) values(company,now()) on conflict(org) do update set name_reviewed_at=now();return;
 end if;
 if action='remove_name' and owner then
 update public.orders set buyer_name='—',name_removed=true where organization_id=company and id=contact and status in ('completed','cancelled');return;
 end if;
 select * into c from private.customers where org=company and id=contact for update;
 if not found or not exists(select 1 from public.organizations where id=company and plan_id in ('pro','business')) then raise exception 'Cadastro indisponível'; end if;
 if action='rename' and exists(select 1 from public.orders o where organization_id=company and buyer_phone=c.phone and public.can_access(company,'customers',o.store_id) and public.can_access(company,'customers_edit',o.store_id)) then
 update private.customers set display_name=trim(value) where id=contact;
 elsif action='retain' and owner and c.review_at is not null and length(trim(value)) between 1 and 500 then
 update private.customers set review_at=null,review_reason=trim(value),reviewed_at=now() where id=contact;
 elsif action='erase' and owner then
 perform private.erase_customer(company,c.phone);
 else raise exception 'Ação indisponível';end if;
end $$;
create function private.erase_customer(company uuid,number_text text) returns void language plpgsql set search_path='' as $$
begin
 update public.order_items set note='' where order_id in (select id from public.orders where organization_id=company and buyer_phone=number_text);
 update public.orders set buyer_phone=null,address='',buyer_note='' where organization_id=company and buyer_phone=number_text;
 delete from private.customers where org=company and phone=number_text;
end $$;
create function public.customer_reminders(company uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('names',coalesce(s.name_reviewed_at,g.created_at)<=now()-interval '1 year',
 'deadline',case when s.downgraded_at>now()-interval '30 days' then s.downgraded_at+interval '30 days' end,
 'pending',(select count(*) from private.customers where org=company and review_at is not null and g.plan_id<>'free'),
 'urgent',(select count(*) from private.customers where org=company and review_at<=now()-interval '23 days' and g.plan_id<>'free'))
 from public.organizations g left join private.customer_settings s on s.org=g.id
 where g.id=company and g.owner_id=auth.uid() and public.can_access(company);
$$;
revoke all on function public.customer_reminders(uuid),public.customer_list(uuid,uuid),public.customer_action(uuid,uuid,text,text) from public,anon;
grant execute on function public.customer_reminders(uuid),public.customer_list(uuid,uuid),public.customer_action(uuid,uuid,text,text) to authenticated;

alter function public.privacy_maintenance() rename to privacy_maintenance_cpf;
revoke all on function public.privacy_maintenance_cpf() from public,anon,authenticated,service_role;
create function public.privacy_maintenance() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;r record;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Servidor obrigatório'; end if;
 n:=public.privacy_maintenance_cpf();
 update private.customers c set review_at=now()
 from public.organizations g where g.id=c.org and g.plan_id in ('pro','business') and c.review_at is null
 and greatest(c.last_request,c.reviewed_at)<=now()-interval '12 months';
 for r in select c.* from private.customers c join public.organizations g on g.id=c.org
 where c.review_at<=now()-interval '30 days' and g.plan_id in ('pro','business') for update of c loop
 perform private.erase_customer(r.org,r.phone);
 end loop;
 for r in select o.organization_id,o.buyer_phone from public.orders o join public.organizations g on g.id=o.organization_id
 left join private.customer_settings s on s.org=g.id where g.plan_id='free' and o.buyer_phone is not null
 group by o.organization_id,o.buyer_phone,s.downgraded_at
 having max(o.created_at)<=now()-interval '12 months' and (s.downgraded_at is null or s.downgraded_at<=now()-interval '30 days' or max(o.created_at)>s.downgraded_at-interval '12 months') loop
 update public.orders set buyer_phone=null where organization_id=r.organization_id and buyer_phone=r.buyer_phone;
 delete from private.customers where org=r.organization_id and phone=r.buyer_phone;
 end loop;
 return n;
end $$;
revoke all on function public.privacy_maintenance() from public,anon,authenticated;
grant execute on function public.privacy_maintenance() to service_role;
commit;
