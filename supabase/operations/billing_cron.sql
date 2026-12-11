-- Optional Supabase-hosted scheduler installation. Run once in SQL Editor.
-- Separate from portable application migrations: requires managed extensions.
-- No secrets in this file. Installation alone does not activate the job.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
create extension if not exists supabase_vault;

create or replace function public.configure_billing_cron(job_secret text)
returns bigint language plpgsql security definer set search_path=pg_catalog as $$
declare secret_id uuid; job_id bigint;
begin
  if length(job_secret)<32 or job_secret is null then
    raise exception 'Segredo de sincronização inválido';
  end if;
  perform pg_advisory_xact_lock(hashtext('innexa-billing-cron-setup'));
  select id into secret_id from vault.secrets where name='innexa_billing_cron_secret';
  if secret_id is null then
    perform vault.create_secret(job_secret,'innexa_billing_cron_secret','Innexa billing reconciliation');
  else
    perform vault.update_secret(secret_id,job_secret);
  end if;
  select cron.schedule('innexa-billing-reconciliation','* * * * *',
    $job$
    select net.http_post(
      url := 'https://innexavitrine.vercel.app/api/reconcile-billing',
      headers := jsonb_build_object('Content-Type','application/json',
        'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='innexa_billing_cron_secret')),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
    $job$) into job_id;
  return job_id;
end;
$$;
revoke all on function public.configure_billing_cron(text) from public,anon,authenticated;
grant execute on function public.configure_billing_cron(text) to service_role;

create or replace function public.billing_cron_status()
returns jsonb language sql security definer set search_path=pg_catalog as $$
  select jsonb_build_object(
    'configured',exists(select 1 from cron.job where jobname='innexa-billing-reconciliation' and active),
    'secretConfigured',exists(select 1 from vault.secrets where name='innexa_billing_cron_secret'),
    'schedule',(select schedule from cron.job where jobname='innexa-billing-reconciliation'),
    'lastSchedulerStatus',(select r.status from cron.job_run_details r join cron.job j using(jobid) where j.jobname='innexa-billing-reconciliation' order by r.start_time desc limit 1),
    'legacyJobs',(select count(*) from cron.job where active and jobname<>'innexa-billing-reconciliation' and (command ilike '%reconcile_entitlements%' or command ilike '%functions/v1/entitlements%'))
  );
$$;
revoke all on function public.billing_cron_status() from public,anon,authenticated;
grant execute on function public.billing_cron_status() to service_role;
commit;
