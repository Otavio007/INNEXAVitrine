begin;
alter table public.store_settings add column palette jsonb;
alter table public.store_settings add column address_details jsonb;
create table public.store_banners (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_id uuid not null, path text not null unique, bytes bigint not null check(bytes>0), position integer not null default 0,
 foreign key(store_id,organization_id) references public.stores(id,organization_id) on delete cascade
);
alter table public.store_banners enable row level security;
grant select on public.store_banners to authenticated;
create policy banners_read on public.store_banners for select to authenticated using(public.can_access(organization_id,'settings',store_id));
create function private.guard_banner_limits() returns trigger language plpgsql security definer set search_path='' as $$
declare lim bigint; used bigint;
begin
 perform 1 from public.organizations where id=new.organization_id for update;
 if not public.has_feature(new.organization_id,'customization') then raise exception 'Personalização exige plano compatível'; end if;
 if (select count(*) from public.store_banners where store_id=new.store_id)>=5 then raise exception 'Use até cinco banners por loja'; end if;
 select storage_bytes into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=new.organization_id;
 select (select coalesce(sum(bytes),0) from public.product_images where organization_id=new.organization_id)+(select coalesce(sum(bytes),0) from public.store_banners where organization_id=new.organization_id) into used;
 if used+new.bytes>lim then raise exception 'Limite de armazenamento atingido'; end if;
 return new;
end $$;
create trigger banner_quota before insert on public.store_banners for each row execute function private.guard_banner_limits();
create or replace function private.guard_catalogue_limits() returns trigger language plpgsql security definer set search_path='' as $$
declare lim public.plans; count_used bigint;
begin
 perform 1 from public.organizations where id=new.organization_id for update;
 select p.* into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=new.organization_id;
 if tg_table_name='products' then
 select count(*) into count_used from public.products where organization_id=new.organization_id;
 if count_used>=lim.products_limit then raise exception 'Limite de produtos atingido. Cadastros preservados contam para novos cadastros.'; end if;
 elsif tg_table_name='product_images' then
 select count(*) into count_used from public.product_images where product_id=new.product_id;
 if count_used>=lim.photos_limit then raise exception 'Limite de fotos atingido'; end if;
 select coalesce(sum(bytes),0) into count_used from public.product_images where organization_id=new.organization_id;
 select count_used+coalesce(sum(bytes),0) into count_used from public.store_banners where organization_id=new.organization_id;
 if count_used+new.bytes>lim.storage_bytes then raise exception 'Limite de armazenamento atingido'; end if;
 elsif tg_table_name='product_variants' then
 select count(*) into count_used from public.product_variants where product_id=new.product_id;
 if count_used>=lim.variants_limit or not public.has_feature(new.organization_id,'variants') then raise exception 'Limite de variações atingido'; end if;
 end if;
 return new;
end; $$;

create or replace function public.save_store(shop uuid, data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare org uuid; lim integer; current_count integer; target uuid; palette_key text; banner_id uuid; banner_position integer:=0;
begin
 org:=(data->>'organization_id')::uuid;
 if not public.can_access(org,'settings',shop) then raise exception 'Sem permissão'; end if;
 perform 1 from public.organizations where id=org for update;
 if shop is null then
 select stores_limit into lim from public.plans p join public.organizations o on o.plan_id=p.id where o.id=org;
 select count(*) into current_count from public.stores where organization_id=org;
 if current_count>=lim then raise exception 'Limite de lojas atingido'; end if;
 insert into public.stores(organization_id,name,slug,whatsapp,segment) values(org,data->>'name',data->>'slug',data->>'whatsapp',coalesce(data->>'segment','retail')) returning id into target;
 insert into public.store_settings(id,organization_id) values(target,org);
 else
 target:=shop;
 update public.stores set name=data->>'name',slug=data->>'slug',whatsapp=data->>'whatsapp',
 description=coalesce(data->>'description',''),address=coalesce(data->>'address',''),instagram=coalesce(data->>'instagram',''),
 published=coalesce((data->>'published')::boolean,false),locale=coalesce(data->>'locale','pt-BR'),currency=coalesce(data->>'currency','BRL'),
 primary_color=case when public.has_feature(org,'customization') then coalesce(data->>'primary_color','#1765f3') else primary_color end
 where id=shop and organization_id=org;
 if not found then raise exception 'Loja inexistente'; end if;
 end if;
 if data ? 'settings' then
 update public.store_settings set show_prices=coalesce((data->'settings'->>'show_prices')::boolean,true),
 show_stock=coalesce((data->'settings'->>'show_stock')::boolean,false),delivery=coalesce((data->'settings'->>'delivery')::boolean,false),
 pickup=coalesce((data->'settings'->>'pickup')::boolean,true),delivery_fee=coalesce((data->'settings'->>'delivery_fee')::integer,0),
 hours=coalesce(data->'settings'->'hours','{}'),whatsapp_message=coalesce(data->'settings'->>'whatsapp_message','') where id=target;
 end if;
 if data ? 'address_details' then
 if coalesce(data->'address_details'->>'cep','') !~ '^[0-9]{8}$' or coalesce(data->'address_details'->>'state','') !~ '^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$' or exists(select 1 from unnest(array['street','district','city','number']) k where length(trim(coalesce(data->'address_details'->>k,'')))=0) then raise exception 'Confira todos os campos do endereço'; end if;
 update public.store_settings set address_details=data->'address_details' where id=target;
 update public.stores set address=concat(data->'address_details'->>'street',', ',data->'address_details'->>'number',case when coalesce(data->'address_details'->>'complement','')<>'' then ', '||(data->'address_details'->>'complement') else '' end,' — ',data->'address_details'->>'district',', ',data->'address_details'->>'city',' - ',data->'address_details'->>'state',', CEP ',data->'address_details'->>'cep') where id=target;
 end if;
 if data ? 'palette' then
 if not public.has_feature(org,'customization') then raise exception 'Personalização exige plano compatível'; end if;
 if jsonb_typeof(data->'palette')<>'object' then raise exception 'Paleta inválida'; end if;
 foreach palette_key in array array['background','buttons','cards','text','subtext'] loop
 if coalesce(data->'palette'->>palette_key,'') !~ '^#[0-9a-fA-F]{6}$' then raise exception 'Informe as cinco cores em hexadecimal'; end if;
 end loop;
 update public.store_settings set palette=jsonb_build_object('background',data->'palette'->>'background','buttons',data->'palette'->>'buttons','cards',data->'palette'->>'cards','text',data->'palette'->>'text','subtext',data->'palette'->>'subtext') where id=target;
 end if;
 if data ? 'banner_order' then
 if not public.has_feature(org,'customization') then raise exception 'Personalização exige plano compatível'; end if;
 if jsonb_typeof(data->'banner_order')<>'array' or jsonb_array_length(data->'banner_order')<>(select count(*) from public.store_banners where store_id=target) or (select count(distinct value) from jsonb_array_elements_text(data->'banner_order'))<>jsonb_array_length(data->'banner_order') then raise exception 'Os banners mudaram. Reabra a loja.'; end if;
 for banner_id in select value::uuid from jsonb_array_elements_text(data->'banner_order') loop
 update public.store_banners set position=banner_position where id=banner_id and store_id=target and organization_id=org;
 if not found then raise exception 'Banner inválido'; end if;
 banner_position:=banner_position+1;
 end loop;
 end if;
 return target;
end $$;

do $migration$
begin
 execute replace(pg_get_functiondef('public.public_store(text)'::regprocedure),'public.public_store(', 'private.store_payload(');
end $migration$;
create or replace function public.public_store(shop_slug text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; org uuid; cfg jsonb;
begin
 result:=private.store_payload(shop_slug);
 if result is null then return null; end if;
 select s.organization_id,ss.palette into org,cfg from public.stores s join public.store_settings ss on ss.id=s.id where s.id=(result->>'id')::uuid;
 if public.has_feature(org,'customization') then
 result:=result||jsonb_build_object('palette',cfg,'banners',(select coalesce(jsonb_agg(path order by position,id),'[]') from public.store_banners where store_id=(result->>'id')::uuid));
 end if;
 return result;
end $$;
commit;
