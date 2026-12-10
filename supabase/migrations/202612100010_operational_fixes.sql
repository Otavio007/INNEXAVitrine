begin;
-- A cascade can remove the organization before a child's DELETE audit runs.
create or replace function private.audit_mutation() returns trigger language plpgsql security definer set search_path='' as $$
declare org uuid;
begin
 org:=coalesce(new.organization_id,old.organization_id);
 if not exists(select 1 from public.organizations where id=org) then return coalesce(new,old); end if;
 insert into public.audit_logs(organization_id,actor_id,action,entity_id,before_data,after_data)
 values(org,auth.uid(),tg_table_name||':'||tg_op,coalesce(new.id,old.id),case when tg_op<>'INSERT' then to_jsonb(old) end,case when tg_op<>'DELETE' then to_jsonb(new) end);
 return coalesce(new,old);
end $$;

create or replace function public.begin_subscription(org uuid,target text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.subscriptions; price integer;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 perform 1 from public.organizations where id=org for update;
 select * into s from public.subscriptions where organization_id=org and status<>'expired';
 if s.id is not null and s.status='pending' then
   if s.plan_id<>target then raise exception 'Finalize ou cancele a assinatura pendente antes de escolher outro plano'; end if;
   return to_jsonb(s);
 end if;
 if s.id is not null and (s.paid_until>now() or (s.provider_id is not null and not s.cancel_at_period_end)) then raise exception 'Trate a assinatura atual antes de criar outra'; end if;
 if exists(select 1 from public.subscriptions where organization_id=org and provider_id is not null and not cancel_at_period_end and status='expired') then raise exception 'Cancele a recorrência anterior no provedor antes de contratar novamente'; end if;
 if s.id is not null then update public.subscriptions set status='expired' where id=s.id; end if;
 select price_cents into price from public.plans where id=target and active;
 if target='free' or price is null then raise exception 'Plano inválido'; end if;
 insert into public.subscriptions(organization_id,plan_id,next_price_cents) values(org,target,price) returning * into s;
 return to_jsonb(s);
end $$;

create or replace function public.reconcile_entitlements() returns integer language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions; n integer:=0;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 for sub in select * from public.subscriptions where paid_until is not null and paid_until<=now() and status<>'expired' for update loop
 if sub.cancel_at_period_end then
   perform private.apply_plan(sub.organization_id,'free');update public.subscriptions set status='expired' where id=sub.id;n:=n+1;
 else
   -- A voluntary reduction takes effect at the end of the paid cycle, including during payment grace.
   if sub.pending_plan_id is not null then
     perform private.apply_plan(sub.organization_id,sub.pending_plan_id);
     update public.subscriptions set plan_id=sub.pending_plan_id,pending_plan_id=null where id=sub.id;
   end if;
   if sub.paid_until+interval '7 days'<=now() then
     perform private.apply_plan(sub.organization_id,'free');update public.subscriptions set status='expired' where id=sub.id;n:=n+1;
   else update public.subscriptions set status='past_due' where id=sub.id;
   end if;
 end if;
 end loop;
 delete from private.rate_limits where window_start<now()-interval '1 day';
 return n;
end $$;

create or replace function public.record_subscription_payment(subscription_ref uuid,payment_ref text,payment_status text,amount integer,cycle_end timestamptz,paid_date timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions; previous public.payments; next_plan text;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null then raise exception 'Assinatura não encontrada'; end if;
 perform 1 from public.organizations where id=sub.organization_id for update;
 select * into previous from public.payments where provider_id=payment_ref;
 if previous.status=payment_status then return; end if;
 if previous.id is not null and previous.subscription_id<>sub.id then raise exception 'Pagamento vinculado a outra assinatura'; end if;
 insert into public.payments(organization_id,provider_id,subscription_id,status,amount_cents,paid_at)
 values(sub.organization_id,payment_ref,sub.id,payment_status,amount,paid_date)
 on conflict(provider_id) do update set status=excluded.status,paid_at=excluded.paid_at;
 if payment_status='approved' and (sub.paid_until is null or cycle_end>sub.paid_until)
 and not exists(select 1 from public.subscriptions newer where newer.organization_id=sub.organization_id and newer.id<>sub.id and newer.created_at>=sub.created_at and newer.status<>'expired') then
   next_plan:=coalesce(sub.pending_plan_id,sub.plan_id);
   perform private.apply_plan(sub.organization_id,next_plan);
   update public.subscriptions set plan_id=next_plan,pending_plan_id=null,status=case when cancel_at_period_end then 'cancelled' else 'active' end,paid_until=cycle_end where id=sub.id;
 end if;
 if payment_status in ('refunded','charged_back','in_mediation') then
   insert into public.audit_logs(organization_id,action,after_data) values(sub.organization_id,'payment_requires_review',jsonb_build_object('payment',payment_ref,'status',payment_status));
 end if;
end $$;
commit;
