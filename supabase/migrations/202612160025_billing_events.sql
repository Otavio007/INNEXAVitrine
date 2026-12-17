begin;
alter table private.webhook_events add column resource text, add column failures int not null default 0,
 add column next_at timestamptz, add column failed_at timestamptz, add column alerted_at timestamptz;
create index webhook_due on private.webhook_events(next_at) where next_at is not null;
create function public.billing_event_start(event_key text,resource_id text,topic text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 insert into private.webhook_events(id,resource,payload,next_at) values(event_key,resource_id,jsonb_build_object('topic',topic),now()+interval '2 minutes') on conflict do nothing;
 return found;
end $$;
create function public.billing_event_due() returns table(event_key text,resource_id text,topic text,alert boolean)
language sql security definer set search_path='' as $$
 with due as (select id from private.webhook_events where next_at<=now() order by next_at limit 5 for update skip locked)
 update private.webhook_events w set next_at=now()+interval '2 minutes' from due where due.id=w.id
 returning w.id,w.resource,w.payload->>'topic',w.failures>=4;
$$;
create function public.billing_event_finish(event_key text,outcome text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if outcome='success' then
 update private.webhook_events set next_at=null,processed_at=now() where id=event_key;
 elsif outcome='alerted' then
 update private.webhook_events set next_at=null,alerted_at=now() where id=event_key;
 elsif outcome='failed' then
 update private.webhook_events set failures=failures+1,failed_at=coalesce(failed_at,now()),
 next_at=case failures when 0 then now()+interval '1 minute' when 1 then failed_at+interval '5 minutes' when 2 then failed_at+interval '15 minutes' else now()+interval '2 minutes' end
 where id=event_key and processed_at is null and alerted_at is null;
 end if;
 return exists(select from private.webhook_events where id=event_key and failures>=4 and processed_at is null and alerted_at is null);
end $$;
revoke all on function public.billing_event_start(text,text,text),public.billing_event_due(),public.billing_event_finish(text,text) from public,anon,authenticated;
grant execute on function public.billing_event_start(text,text,text),public.billing_event_due(),public.billing_event_finish(text,text) to service_role;
commit;
