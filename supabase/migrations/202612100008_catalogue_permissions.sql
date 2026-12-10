begin;
create function public.reorder_categories(org uuid,ordered_ids uuid[]) returns void
language plpgsql security definer set search_path='' as $$
declare category uuid; ordinal integer:=0;
begin
 if not public.can_access(org,'catalogue') then raise exception 'Sem permissão de catálogo'; end if;
 perform 1 from public.organizations where id=org for update;
 if cardinality(ordered_ids)<>(select count(*) from public.categories where organization_id=org)
 or cardinality(ordered_ids)<>(select count(distinct id) from unnest(ordered_ids) id)
 or exists(select 1 from unnest(ordered_ids) x where not exists(select 1 from public.categories where id=x and organization_id=org)) then raise exception 'Lista de categorias inválida'; end if;
 foreach category in array ordered_ids loop
 update public.categories set position=ordinal where id=category and organization_id=org;
 ordinal:=ordinal+1;
 end loop;
end $$;
revoke all on function public.reorder_categories(uuid,uuid[]) from public;
grant execute on function public.reorder_categories(uuid,uuid[]) to authenticated;
do $$ declare tbl text; begin
 foreach tbl in array array['categories','product_variants','addon_groups','addon_options','store_products','store_variants','product_quantity_prices'] loop
 execute format('create trigger change_audit after insert or update or delete on public.%I for each row execute function private.audit_mutation()',tbl);
 end loop;
end $$;
-- Catalogue rows cannot be moved between organizations to evade quotas or permissions.
create function private.immutable_organization() returns trigger language plpgsql set search_path='' as $$
begin
 if new.organization_id is distinct from old.organization_id then raise exception 'A organização do registro não pode ser alterada'; end if;
 return new;
end $$;
do $$ declare tbl text; begin
 foreach tbl in array array['categories','products','product_variants','addon_groups','addon_options','product_attributes','attribute_values','product_addon_groups'] loop
 execute format('create trigger immutable_organization before update on public.%I for each row execute function private.immutable_organization()',tbl);
 end loop;
end $$;
commit;
