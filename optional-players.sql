begin;
alter table public.events add column if not exists event_end_date date check (event_end_date >= event_date);
create or replace function public.portal_results(eid uuid, places jsonb, roster jsonb)
returns void language plpgsql security invoker set search_path=public as $results$
declare b record; p jsonb; rid uuid; pid uuid; i int:=0;
begin
 if (auth.jwt()->'app_metadata'->>'role') is distinct from 'admin' then raise exception 'Admin required'; end if;
 perform 1 from events where id=eid for update;
 if not found then raise exception 'Unknown event'; end if;
 delete from results where event_id=eid;
 for b in select code,id from branches join jsonb_array_elements_text(places) with ordinality as x(val,pos) on code=val order by pos loop
   i:=i+1;
   insert into results(event_id,placement,branch_id) values(eid,i,b.id) returning id into rid;
   for p in select value from jsonb_array_elements(roster) where value->>'branch'=b.code loop
     insert into players(name,gender,branch_id) values(p->>'name',p->>'gender',b.id) returning id into pid;
     insert into result_players(result_id,player_id) values(rid,pid);
   end loop;
 end loop;
 if i=0 then raise exception 'Missing placement'; end if;
 update events set status='Completed' where id=eid;
 insert into activity_log(action,actor) select 'Results saved: '||name,auth.uid() from events where id=eid;
end;
$results$;
grant execute on function public.portal_results(uuid,jsonb,jsonb) to authenticated;
commit;
