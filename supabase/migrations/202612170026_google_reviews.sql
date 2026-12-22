begin;
alter table public.store_settings
 add column google_profile_url text not null default '',
 add column google_review_url text not null default '',
 add column google_show_profile boolean not null default false,
 add column google_show_review boolean not null default false,
 add column google_after_order boolean not null default false;

create function private.valid_google_review_url(link text) returns boolean
language sql immutable strict set search_path='' as $$
 select length(link)<=2048 and link !~ '[[:space:][:cntrl:]\\]' and
 link ~* '^https://(((www\.|maps\.)?google\.com(\.br)?/maps/|maps\.google\.com(\.br)?/|maps\.app\.goo\.gl/|goo\.gl/maps/|g\.page/|share\.google/|search\.google\.com/local/(write|place)review\?placeid=|business\.google\.com/)([^[:space:]]+))$'
$$;
alter table public.store_settings add constraint google_links_valid check (
 (google_profile_url='' or private.valid_google_review_url(google_profile_url))
 and (google_review_url='' or private.valid_google_review_url(google_review_url))
 and (not google_show_profile or google_profile_url<>'')
 and (not (google_show_review or google_after_order) or google_review_url<>'')
);

-- Extend the existing authorised save transaction and public projection.
do $migration$
declare def text;
begin
 def:=pg_get_functiondef('public.save_store(uuid,jsonb)'::regprocedure);
 if position('return target;' in def)=0 then raise exception 'save_store incompatível'; end if;
 execute replace(def,'return target;',$patch$
 if data->'settings' ? 'google' then
   if not exists(select 1 from public.organizations where id=org and plan_id in ('pro','business')) then
     raise exception 'Avaliações do Google exigem Pro ou Business';
   end if;
   update public.store_settings set
    google_profile_url=btrim(data#>>'{settings,google,profile}'),
    google_review_url=btrim(data#>>'{settings,google,review}'),
    google_show_profile=(data#>>'{settings,google,showProfile}')::boolean,
    google_show_review=(data#>>'{settings,google,showReview}')::boolean,
    google_after_order=(data#>>'{settings,google,afterOrder}')::boolean
   where id=target and organization_id=org;
 end if;
 return target;$patch$);
 def:=pg_get_functiondef('public.public_store(text)'::regprocedure);
 if position('''cartEnabled'',' in def)=0 then raise exception 'public_store incompatível'; end if;
 execute replace(def,'''cartEnabled'',',$patch$'google',(
   select jsonb_strip_nulls(jsonb_build_object(
    'profile',case when g.google_show_profile then g.google_profile_url end,
    'review',case when g.google_show_review then g.google_review_url end,
    'afterOrder',case when g.google_after_order and g.cart_enabled then g.google_review_url end
   )) from public.store_settings g join public.organizations o on o.id=g.organization_id
   where g.id=(result->>'id')::uuid and o.plan_id in ('pro','business')
 ),'cartEnabled',$patch$);
end $migration$;
commit;
