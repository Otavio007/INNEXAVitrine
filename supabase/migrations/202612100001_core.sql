-- INNEXA Vitrine / PostgreSQL 15+ with Supabase Auth and Storage.
begin;
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '', locale text not null default 'pt-BR',
 created_at timestamptz not null default now()
);
create table public.plans (
 id text primary key check(id in ('free','pro','business')), name text not null,
 price_cents integer not null check(price_cents>=0), stores_limit integer not null check(stores_limit>0),
 products_limit integer not null check(products_limit>0), storage_bytes bigint not null check(storage_bytes>0),
 photos_limit integer not null check(photos_limit>0), variants_limit integer not null check(variants_limit>=0),
 users_limit integer not null check(users_limit>0), active boolean not null default true
);
create table public.plan_features (
 plan_id text references public.plans(id) on delete cascade,
 feature text not null, enabled boolean not null default false, primary key(plan_id,feature)
);
insert into public.plans values
 ('free','Gratuito',0,1,15,104857600,3,0,1,true),
 ('pro','Pro',2990,3,200,1073741824,5,50,3,true),
 ('business','Business',4990,5,1000,5368709120,8,100,10,true);
insert into public.plan_features select p.id,f.feature,(p.id<>'free') from public.plans p cross join
 (values ('variants'),('addons'),('stock'),('customization'),('statistics'),('remove_brand')) f(feature);
insert into public.plan_features select id,'quantity_prices',id='business' from public.plans;
insert into public.plan_features select id,'advanced_reports',id='business' from public.plans;

create table public.organizations (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
 name text not null check(length(name) between 1 and 120), plan_id text not null default 'free' references public.plans(id),
 blocked boolean not null default false, created_at timestamptz not null default now()
);
create table public.stores (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null check(length(name) between 1 and 120), slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
 segment text not null default 'retail', whatsapp text not null check(whatsapp ~ '^[1-9][0-9]{9,14}$'),
 description text not null default '', address text not null default '', instagram text not null default '',
 logo_url text, cover_url text, primary_color text not null default '#1765f3', secondary_color text not null default '#101b32',
 currency text not null default 'BRL' check(currency in ('BRL','EUR','USD','GBP')), locale text not null default 'pt-BR' check(locale in ('pt-BR','en','es')),
 published boolean not null default false, blocked boolean not null default false,
 created_at timestamptz not null default now(), unique(id,organization_id)
);
create table public.organization_members (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, role text not null default 'staff' check(role in ('owner','staff')),
 permissions text[] not null default '{}', store_ids uuid[] not null default '{}',
 created_at timestamptz not null default now(), unique(organization_id,user_id)
);
create table public.store_settings (
 id uuid primary key references public.stores(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 hours jsonb not null default '{}', show_prices boolean not null default true, show_stock boolean not null default false,
 delivery boolean not null default false, pickup boolean not null default true,
 delivery_fee integer not null default 0 check(delivery_fee>=0), whatsapp_message text not null default '',
 seo_enabled boolean not null default true, foreign key(id,organization_id) references public.stores(id,organization_id)
);
create table public.categories (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, image_url text, position integer not null default 0, active boolean not null default true,
 unique(id,organization_id)
);
create table public.products (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 category_id uuid, name text not null check(length(name) between 1 and 160), description text not null default '',
 sku text not null default '', unit text not null default 'un', minimum_quantity integer not null default 1 check(minimum_quantity>0),
 lead_time text not null default '', created_at timestamptz not null default now(),
 unique(id,organization_id), foreign key(category_id,organization_id) references public.categories(id,organization_id)
);
create table public.store_products (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_id uuid not null, product_id uuid not null,
 price_cents integer not null default 0 check(price_cents>=0), sale_price_cents integer check(sale_price_cents>=0),
 inquiry boolean not null default false, available boolean not null default true, published boolean not null default true,
 featured boolean not null default false, stock_mode text not null default 'untracked' check(stock_mode in ('block','allow_negative','untracked')),
 stock integer not null default 0, low_stock integer not null default 3, position integer not null default 0,
 unique(store_id,product_id), unique(id,organization_id),
 foreign key(store_id,organization_id) references public.stores(id,organization_id) on delete cascade,
 foreign key(product_id,organization_id) references public.products(id,organization_id) on delete cascade,
 check(stock_mode<>'block' or stock>=0)
);
create table public.product_images (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 product_id uuid not null, path text not null unique, bytes bigint not null check(bytes>0), position integer not null default 0,
 foreign key(product_id,organization_id) references public.products(id,organization_id) on delete cascade
);
create table public.product_attributes (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 product_id uuid not null, name text not null, unique(id,organization_id),
 foreign key(product_id,organization_id) references public.products(id,organization_id) on delete cascade
);
create table public.attribute_values (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 attribute_id uuid not null, value text not null,
 foreign key(attribute_id,organization_id) references public.product_attributes(id,organization_id) on delete cascade
);
create table public.product_variants (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 product_id uuid not null, name text not null, sku text not null default '', attributes jsonb not null default '{}', image_path text,
 unique(id,organization_id), foreign key(product_id,organization_id) references public.products(id,organization_id) on delete cascade
);
create table public.store_variants (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_product_id uuid not null, variant_id uuid not null, price_cents integer check(price_cents>=0),
 stock integer not null default 0, available boolean not null default true, unique(store_product_id,variant_id),
 foreign key(store_product_id,organization_id) references public.store_products(id,organization_id) on delete cascade,
 foreign key(variant_id,organization_id) references public.product_variants(id,organization_id) on delete cascade
);
create table public.product_quantity_prices (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_product_id uuid not null, minimum integer not null check(minimum>0), price_cents integer not null check(price_cents>=0),
 unique(store_product_id,minimum), foreign key(store_product_id,organization_id) references public.store_products(id,organization_id) on delete cascade
);
create table public.addon_groups (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, minimum integer not null default 0 check(minimum>=0), maximum integer not null default 1 check(maximum>=minimum),
 unique(id,organization_id)
);
create table public.addon_options (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 group_id uuid not null, name text not null, price_cents integer not null default 0 check(price_cents>=0), available boolean not null default true,
 foreign key(group_id,organization_id) references public.addon_groups(id,organization_id) on delete cascade
);
create table public.product_addon_groups (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 product_id uuid not null, group_id uuid not null, unique(product_id,group_id),
 foreign key(product_id,organization_id) references public.products(id,organization_id) on delete cascade,
 foreign key(group_id,organization_id) references public.addon_groups(id,organization_id) on delete cascade
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_id uuid not null, reference text not null unique default ('IV-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 request_key uuid not null, status text not null default 'initiated' check(status in ('initiated','received','confirmed','preparing','ready','completed','cancelled')),
 buyer_name text not null check(length(buyer_name) between 1 and 120), buyer_note text not null default '', address text not null default '',
 fulfillment text not null check(fulfillment in ('pickup','delivery')), payment_preference text not null default '',
 subtotal_cents integer not null default 0, delivery_fee_cents integer not null default 0, has_inquiry boolean not null default false,
 version integer not null default 1, confirmed_at timestamptz, created_at timestamptz not null default now(),
 unique(store_id,request_key), unique(id,organization_id), foreign key(store_id,organization_id) references public.stores(id,organization_id)
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 order_id uuid not null, product_id uuid not null, variant_id uuid, name text not null, variant_name text,
 quantity integer not null check(quantity between 1 and 10000), unit_price_cents integer check(unit_price_cents>=0),
 note text not null default '', stock_deducted integer not null default 0, stock_restored integer not null default 0,
 unique(id,organization_id), foreign key(order_id,organization_id) references public.orders(id,organization_id) on delete cascade,
 foreign key(product_id,organization_id) references public.products(id,organization_id),
 foreign key(variant_id,organization_id) references public.product_variants(id,organization_id),
 check(stock_restored between 0 and stock_deducted)
);
create table public.order_item_addons (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 order_item_id uuid not null, option_id uuid, name text not null, price_cents integer not null check(price_cents>=0),
 foreign key(order_item_id,organization_id) references public.order_items(id,organization_id) on delete cascade
);
create table public.stock_movements (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_product_id uuid not null, variant_id uuid, order_id uuid, delta integer not null check(delta<>0),
 reason text not null, actor_id uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key(store_product_id,organization_id) references public.store_products(id,organization_id),
 foreign key(variant_id,organization_id) references public.product_variants(id,organization_id),
 foreign key(order_id,organization_id) references public.orders(id,organization_id)
);
create table public.subscriptions (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 provider_id text unique, plan_id text not null references public.plans(id), pending_plan_id text references public.plans(id),
 status text not null default 'pending' check(status in ('pending','active','past_due','cancelled','expired')),
 paid_until timestamptz, cancel_at_period_end boolean not null default false,
 next_price_cents integer, created_at timestamptz not null default now()
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 provider_id text not null unique, subscription_id uuid references public.subscriptions(id), status text not null,
 amount_cents integer not null, currency text not null default 'BRL', paid_at timestamptz, created_at timestamptz not null default now()
);
create unique index one_live_subscription on public.subscriptions(organization_id) where status<>'expired';
create table public.analytics_events (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
 store_id uuid not null, product_id uuid, event text not null check(event in ('store_view','product_view','request_started')),
 created_at timestamptz not null default now(), foreign key(store_id,organization_id) references public.stores(id,organization_id)
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), organization_id uuid references public.organizations(id) on delete cascade,
 actor_id uuid references auth.users(id), action text not null, entity_id uuid, before_data jsonb, after_data jsonb,
 created_at timestamptz not null default now()
);
create table private.platform_admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.rate_limits (key text primary key, hits integer not null, window_start timestamptz not null default now());
create table private.webhook_events (id text primary key, received_at timestamptz not null default now(), processed_at timestamptz, payload jsonb not null);

create function public.is_platform_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.platform_admins where user_id=auth.uid());
$$;
create function public.can_access(org uuid, permission text default 'read', shop uuid default null) returns boolean
language sql stable security definer set search_path='' as $$
 select public.is_platform_admin() or exists(select 1 from public.organization_members m where m.organization_id=org and m.user_id=auth.uid()
 and (m.role='owner' or ((permission='read' or permission=any(m.permissions)) and (shop is null or shop=any(m.store_ids)))));
$$;
create function public.has_feature(org uuid, feature_name text) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select f.enabled from public.organizations o join public.plan_features f on f.plan_id=o.plan_id where o.id=org and f.feature=feature_name and not o.blocked),false);
$$;
create function public.create_organization(org_name text, shop_name text, shop_slug text, phone text, segment_name text default 'retail') returns uuid
language plpgsql security definer set search_path='' as $$
declare org uuid; shop uuid;
begin
 if auth.uid() is null then raise exception 'Login obrigatório'; end if;
 if exists(select 1 from public.organizations where owner_id=auth.uid()) then raise exception 'Use sua assinatura existente'; end if;
 insert into public.profiles(id) values(auth.uid()) on conflict do nothing;
 insert into public.organizations(name,owner_id) values(org_name,auth.uid()) returning id into org;
 insert into public.organization_members(organization_id,user_id,role) values(org,auth.uid(),'owner');
 insert into public.stores(organization_id,name,slug,whatsapp,segment) values(org,shop_name,shop_slug,phone,segment_name) returning id into shop;
 insert into public.store_settings(id,organization_id) values(shop,org);
 return org;
end; $$;

-- All sensitive mutations use permission-specific policies. Public reads use a sanitized RPC.
alter table public.profiles enable row level security;
create policy own_profile on public.profiles for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
alter table public.plans enable row level security;
create policy read_plans on public.plans for select using(active or public.is_platform_admin());
create policy admin_plans on public.plans for all to authenticated using(public.is_platform_admin()) with check(public.is_platform_admin());
alter table public.plan_features enable row level security;
create policy read_features on public.plan_features for select using(true);
create policy admin_features on public.plan_features for all to authenticated using(public.is_platform_admin()) with check(public.is_platform_admin());
alter table public.organizations enable row level security;
create policy org_read on public.organizations for select to authenticated using(public.can_access(id));
create policy org_admin on public.organizations for update to authenticated using(public.is_platform_admin()) with check(public.is_platform_admin());
alter table public.organization_members enable row level security;
create policy members_read on public.organization_members for select to authenticated using(public.can_access(organization_id));
-- Membership changes intentionally only through a checked server function (no direct client writes).
do $$ declare tbl text; begin
 foreach tbl in array array['stores','store_settings','categories','products','store_products','product_images','product_attributes','attribute_values','product_variants','store_variants','product_quantity_prices','addon_groups','addon_options','product_addon_groups','orders','order_items','order_item_addons','stock_movements','subscriptions','payments','analytics_events','audit_logs'] loop
 execute format('alter table public.%I enable row level security',tbl);
 if tbl in ('stores','store_settings') then
 execute format('create policy tenant_read on public.%I for select to authenticated using(public.can_access(organization_id,''read'',id))',tbl);
 elsif tbl in ('store_products','orders','analytics_events') then
 execute format('create policy tenant_read on public.%I for select to authenticated using(public.can_access(organization_id,''read'',store_id))',tbl);
 else
 execute format('create policy tenant_read on public.%I for select to authenticated using(public.can_access(organization_id))',tbl);
 end if;
 execute format('create index on public.%I(organization_id)',tbl);
 end loop;
end $$;
-- Common catalogue needs explicit catalogue permission; store-specific edits are RPC only.
do $$ declare tbl text; begin
 foreach tbl in array array['categories','products','product_images','product_attributes','attribute_values','product_variants','addon_groups','addon_options','product_addon_groups'] loop
 execute format('create policy catalogue_write on public.%I for all to authenticated using(public.can_access(organization_id,''catalogue'')) with check(public.can_access(organization_id,''catalogue''))',tbl);
 end loop;
end $$;
create index on public.order_items(order_id);
create index on public.orders(store_id,created_at desc);
create index on public.analytics_events(store_id,created_at desc);
create index on public.product_images(product_id,position);

create function private.guard_catalogue_limits() returns trigger language plpgsql security definer set search_path='' as $$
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
 if count_used+new.bytes>lim.storage_bytes then raise exception 'Limite de armazenamento atingido'; end if;
 elsif tg_table_name='product_variants' then
 select count(*) into count_used from public.product_variants where product_id=new.product_id;
 if count_used>=lim.variants_limit or not public.has_feature(new.organization_id,'variants') then raise exception 'Limite de variações atingido'; end if;
 end if;
 return new;
end; $$;
create trigger products_quota before insert on public.products for each row execute function private.guard_catalogue_limits();
create trigger images_quota before insert on public.product_images for each row execute function private.guard_catalogue_limits();
create trigger variants_quota before insert on public.product_variants for each row execute function private.guard_catalogue_limits();

create function private.audit_mutation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_logs(organization_id,actor_id,action,entity_id,before_data,after_data)
 values(coalesce(new.organization_id,old.organization_id),auth.uid(),tg_table_name||':'||tg_op,coalesce(new.id,old.id),case when tg_op<>'INSERT' then to_jsonb(old) end,case when tg_op<>'DELETE' then to_jsonb(new) end);
 return coalesce(new,old);
end; $$;
create trigger products_audit after insert or update or delete on public.products for each row execute function private.audit_mutation();
create trigger stores_audit after insert or update or delete on public.stores for each row execute function private.audit_mutation();
create trigger members_audit after insert or update or delete on public.organization_members for each row execute function private.audit_mutation();
revoke all on all tables in schema private from anon,authenticated;
revoke all on all functions in schema private from public,anon,authenticated;
revoke all on all functions in schema public from public;
grant execute on function public.is_platform_admin(),public.can_access(uuid,text,uuid),public.has_feature(uuid,text) to authenticated;
grant execute on function public.create_organization(text,text,text,text,text) to authenticated;
commit;
