-- Run AFTER migration 020. Uses the secret already installed by billing_cron.sql.
-- This job is independent of billing feature flags. Enable PRIVACY_RETENTION_ENABLED only after verification.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('innexa-privacy-maintenance','*/15 * * * *', $job$
 select net.http_post(
  url := 'https://innexavitrine.vercel.app/api/privacy-maintenance',
  headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' ||
   (select decrypted_secret from vault.decrypted_secrets where name='innexa_billing_cron_secret')),
  body := '{}'::jsonb, timeout_milliseconds := 30000
 );
$job$);
commit;
