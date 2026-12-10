-- Opcional: dados demonstrativos para uma loja de desenvolvimento já criada pelo aplicativo.
-- Substitua PREENCHA_O_SLUG e execute somente no ambiente de testes escolhido.
-- Não cria usuários fictícios no Auth e não publica a loja automaticamente.
begin;
do $$
declare target_slug text:='PREENCHA_O_SLUG'; shop public.stores; category uuid; item uuid;
begin
 select * into shop from public.stores where slug=target_slug;
 if shop.id is null then raise exception 'Crie uma loja no aplicativo e preencha seu slug neste arquivo'; end if;
 select id into category from public.categories where organization_id=shop.organization_id and name='Demonstração' limit 1;
 if category is null then insert into public.categories(organization_id,name) values(shop.organization_id,'Demonstração') returning id into category; end if;
 select id into item from public.products where organization_id=shop.organization_id and sku='DEMO-001' limit 1;
 if item is null then
 insert into public.products(organization_id,category_id,name,description,sku) values(shop.organization_id,category,'Produto de demonstração','Edite este item e adicione suas próprias fotos pelo painel.','DEMO-001') returning id into item;
 end if;
 insert into public.store_products(organization_id,store_id,product_id,price_cents,stock_mode,published)
 values(shop.organization_id,shop.id,item,1500,'untracked',false) on conflict(store_id,product_id) do nothing;
end $$;
commit;
