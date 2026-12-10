begin;
do $migration$
declare definition text;
begin
 definition:=pg_get_functiondef('public.save_store(uuid,jsonb)'::regprocedure);
 if position('appearance_only' in definition)>0 then raise exception 'A atualização de aparência já foi aplicada'; end if;
 definition:=replace(definition,'target:=shop;',$guard$target:=shop;
 if not exists(select 1 from public.stores where id=shop and organization_id=org) then raise exception 'Loja inexistente'; end if;
 if not coalesce((data->>'appearance_only')::boolean,false) then$guard$);
 definition:=regexp_replace(definition,$pattern$if not found then raise exception 'Loja inexistente';\s*end if;\s*end if;$pattern$,$replacement$if not found then raise exception 'Loja inexistente'; end if;
 end if;
 end if;$replacement$);
 if position('appearance_only' in definition)=0 then raise exception 'Função de loja inesperada'; end if;
 execute definition;
end $migration$;
commit;
