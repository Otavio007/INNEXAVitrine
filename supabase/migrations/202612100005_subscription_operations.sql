begin;
create function public.begin_subscription(org uuid,target text) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.subscriptions;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 perform 1 from public.organizations where id=org for update;
 select * into s from public.subscriptions where organization_id=org and status<>'expired';
 if s.id is not null and s.status='pending' then return to_jsonb(s); end if;
 if s.id is not null and (s.paid_until>now() or (s.provider_id is not null and not s.cancel_at_period_end and s.status<>'expired')) then raise exception 'Trate a assinatura atual antes de criar outra'; end if;
 if s.id is not null then update public.subscriptions set status='expired' where id=s.id; end if;
 insert into public.subscriptions(organization_id,plan_id) values(org,target) returning * into s;
 return to_jsonb(s);
end $$;
create function public.record_plan_change(org uuid,target text,immediate boolean) returns void language plpgsql security definer set search_path='' as $$
declare price integer;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 perform 1 from public.organizations where id=org for update;
 select price_cents into price from public.plans where id=target;
 if immediate then update public.organizations set plan_id=target where id=org; end if;
 update public.subscriptions set pending_plan_id=target,next_price_cents=price where organization_id=org and status<>'expired';
 insert into public.audit_logs(organization_id,action,after_data) values(org,'plan_change',jsonb_build_object('target',target,'immediate',immediate));
end $$;
create function public.record_subscription_payment(subscription_ref uuid,payment_ref text,payment_status text,amount integer,cycle_end timestamptz,paid_date timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions; previous public.payments; next_plan text;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null then raise exception 'Assinatura não encontrada'; end if;
 select * into previous from public.payments where provider_id=payment_ref;
 if previous.status=payment_status then return; end if;
 insert into public.payments(organization_id,provider_id,subscription_id,status,amount_cents,paid_at)
 values(sub.organization_id,payment_ref,sub.id,payment_status,amount,paid_date)
 on conflict(provider_id) do update set status=excluded.status,paid_at=excluded.paid_at;
 if payment_status='approved' and (sub.paid_until is null or cycle_end>sub.paid_until) then
 next_plan:=coalesce(sub.pending_plan_id,sub.plan_id);
 perform private.apply_plan(sub.organization_id,next_plan);
 update public.subscriptions set plan_id=next_plan,pending_plan_id=null,status=case when cancel_at_period_end then 'cancelled' else 'active' end,paid_until=cycle_end where id=sub.id;
 end if;
 if payment_status in ('refunded','charged_back','in_mediation') then
 insert into public.audit_logs(organization_id,action,after_data) values(sub.organization_id,'payment_requires_review',jsonb_build_object('payment',payment_ref,'status',payment_status));
 end if;
end $$;
revoke all on function public.begin_subscription(uuid,text),public.record_plan_change(uuid,text,boolean),public.record_subscription_payment(uuid,text,text,integer,timestamptz,timestamptz) from public;
grant execute on function public.begin_subscription(uuid,text),public.record_plan_change(uuid,text,boolean),public.record_subscription_payment(uuid,text,text,integer,timestamptz,timestamptz) to service_role;
commit;
