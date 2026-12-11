begin;
alter table public.subscriptions add column source_plan_id text;
alter table public.subscriptions add column checkout_started_at timestamptz;
alter table public.subscriptions add column invoice_sync_offset integer not null default 0 check(invoice_sync_offset>=0);
alter table public.subscriptions add column billing_amount_cents integer check(billing_amount_cents>0);
alter table public.subscriptions add column merchant_id text;
alter table public.subscriptions add column provider_status text;
alter table public.subscriptions add column provider_updated_at timestamptz;
alter table public.subscriptions add column last_synced_at timestamptz;
create function public.prepare_billing_contract(subscription_ref uuid,source_plan text,expected_amount integer,merchant text) returns void language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null or sub.status<>'pending' or sub.provider_id is not null then raise exception 'Contrato indisponível para configuração'; end if;
 if expected_amount<=0 or expected_amount is distinct from sub.next_price_cents or nullif(merchant,'') is null or nullif(source_plan,'') is null then raise exception 'Configuração de cobrança inválida'; end if;
 if sub.source_plan_id is not null and (sub.source_plan_id<>source_plan or sub.billing_amount_cents<>expected_amount or sub.merchant_id<>merchant) then raise exception 'Contrato já configurado com outros valores'; end if;
 update public.subscriptions set source_plan_id=source_plan,billing_amount_cents=expected_amount,merchant_id=merchant where id=sub.id;
end $$;
create function public.record_billing_state(subscription_ref uuid,provider_ref text,new_status text,modified_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 if new_status not in ('pending','authorized','paused','canceled','cancelled') or nullif(provider_ref,'') is null or modified_at is null then raise exception 'Estado da assinatura inválido'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null then raise exception 'Contrato não encontrado'; end if;
 if sub.provider_id is not null and sub.provider_id<>provider_ref then raise exception 'Contrato vinculado a outra assinatura'; end if;
 if sub.provider_updated_at is not null and modified_at<sub.provider_updated_at then return; end if;
 if sub.provider_status in ('canceled','cancelled') and new_status not in ('canceled','cancelled') then return; end if;
 update public.subscriptions set provider_id=provider_ref,provider_status=new_status,provider_updated_at=modified_at,last_synced_at=now(),
 cancel_at_period_end=case when new_status in ('canceled','cancelled','paused') then true when new_status='authorized' and sub.provider_status='paused' and sub.status<>'expired' then false else cancel_at_period_end end,
 status=case when status='expired' then status when new_status in ('canceled','cancelled','paused') then 'cancelled' when new_status='authorized' and sub.provider_status='paused' and paid_until>now() then 'active' when new_status='authorized' and sub.provider_status='paused' then 'pending' else status end where id=sub.id;
end $$;
create or replace function public.record_subscription_payment(subscription_ref uuid,payment_ref text,payment_status text,amount integer,cycle_end timestamptz,paid_date timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions; previous public.payments; next_plan text; org_disabled boolean;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 if nullif(payment_ref,'') is null or amount<0 then raise exception 'Pagamento inválido'; end if;
 perform pg_advisory_xact_lock(hashtext('mp-payment:'||payment_ref));
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null then raise exception 'Assinatura não encontrada'; end if;
 select deactivated_at is not null into org_disabled from public.organizations where id=sub.organization_id for update;
 select * into previous from public.payments where provider_id=payment_ref;
 if previous.id is not null and previous.subscription_id<>sub.id then raise exception 'Pagamento vinculado a outra assinatura'; end if;
 if previous.status=payment_status then return; end if;
 if previous.status in ('refunded','charged_back') and payment_status not in ('refunded','charged_back') then return; end if;
 if payment_status='approved' and (paid_date is null or cycle_end is null or amount<=0 or (sub.billing_amount_cents is not null and amount<>coalesce(sub.next_price_cents,sub.billing_amount_cents))) then raise exception 'Pagamento aprovado incompatível com o contrato'; end if;
 insert into public.payments(organization_id,provider_id,subscription_id,status,amount_cents,paid_at) values(sub.organization_id,payment_ref,sub.id,payment_status,amount,paid_date)
 on conflict(provider_id) do update set status=excluded.status,paid_at=excluded.paid_at;
 if payment_status='approved' and not org_disabled and (sub.paid_until is null or cycle_end>sub.paid_until)
 and not exists(select 1 from public.subscriptions newer where newer.organization_id=sub.organization_id and newer.id<>sub.id and newer.created_at>=sub.created_at and newer.status<>'expired') then
 next_plan:=coalesce(sub.pending_plan_id,sub.plan_id);
 perform private.apply_plan(sub.organization_id,next_plan);
 update public.subscriptions set plan_id=next_plan,pending_plan_id=null,status=case when cancel_at_period_end then 'cancelled' else 'active' end,paid_until=cycle_end where id=sub.id;
 end if;
 if payment_status in ('refunded','charged_back','in_mediation') then insert into public.audit_logs(organization_id,action,after_data) values(sub.organization_id,'payment_requires_review',jsonb_build_object('payment',payment_ref,'status',payment_status)); end if;
end $$;
revoke all on function public.prepare_billing_contract(uuid,text,integer,text),public.record_billing_state(uuid,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.prepare_billing_contract(uuid,text,integer,text),public.record_billing_state(uuid,text,text,timestamptz) to service_role;
create function public.claim_billing_checkout(subscription_ref uuid) returns void language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null or sub.status<>'pending' or sub.source_plan_id is null or sub.provider_id is not null then raise exception 'Contrato indisponível'; end if;
 if sub.checkout_started_at is not null then raise exception 'A contratação já foi iniciada. Aguarde a confirmação ou solicite a verificação antes de tentar novamente'; end if;
 update public.subscriptions set checkout_started_at=now() where id=sub.id;
end $$;
create function public.reconcile_billing_entitlement(subscription_ref uuid) returns void language plpgsql security definer set search_path='' as $$
declare sub public.subscriptions;
begin
 if auth.role()<>'service_role' then raise exception 'Servidor obrigatório'; end if;
 select * into sub from public.subscriptions where id=subscription_ref for update;
 if sub.id is null or sub.status='expired' or sub.paid_until is null or sub.paid_until>now() then return; end if;
 perform 1 from public.organizations where id=sub.organization_id for update;
 if exists(select 1 from public.subscriptions newer where newer.organization_id=sub.organization_id and newer.id<>sub.id and newer.created_at>=sub.created_at and newer.status<>'expired') then return; end if;
 if sub.cancel_at_period_end or sub.paid_until+interval '7 days'<=now() then
 perform private.apply_plan(sub.organization_id,'free');update public.subscriptions set status='expired' where id=sub.id;
 else
 if sub.pending_plan_id is not null then perform private.apply_plan(sub.organization_id,sub.pending_plan_id); end if;
 update public.subscriptions set plan_id=coalesce(pending_plan_id,plan_id),pending_plan_id=null,status='past_due' where id=sub.id;
 end if;
end $$;
revoke all on function public.claim_billing_checkout(uuid),public.reconcile_billing_entitlement(uuid) from public,anon,authenticated;
grant execute on function public.claim_billing_checkout(uuid),public.reconcile_billing_entitlement(uuid) to service_role;
-- Preserve the single-live-contract constraint when deactivating an owner with history.
do $migration$
declare definition text;
begin
 definition:=pg_get_functiondef('public.deactivate_account(uuid)'::regprocedure);
 definition:=replace(definition,'set cancel_at_period_end=true,status=''cancelled''','set cancel_at_period_end=true,status=case when status=''expired'' then ''expired'' else ''cancelled'' end');
 execute definition;
end $migration$;
commit;
