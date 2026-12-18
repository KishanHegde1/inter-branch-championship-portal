begin;
-- Apply once in Supabase SQL editor. RLS gives public read-only access and admin-only writes.
create table if not exists seasons(id uuid primary key default gen_random_uuid(), name text not null, active boolean default true, created_at timestamptz default now());
create table if not exists branches(id uuid primary key default gen_random_uuid(), code text not null unique, name text not null);
create table if not exists events(id uuid primary key default gen_random_uuid(), season_id uuid references seasons(id), name text not null, sport text not null, event_date date, event_type text not null, gender text not null, description text, status text not null default 'Upcoming', created_at timestamptz default now());
create table if not exists players(id uuid primary key default gen_random_uuid(), name text not null, branch_id uuid references branches(id), gender text not null, created_at timestamptz default now());
create table if not exists results(id uuid primary key default gen_random_uuid(), event_id uuid not null references events(id) on delete cascade, placement int not null check(placement between 1 and 4), branch_id uuid not null references branches(id), created_at timestamptz default now(), unique(event_id,placement), unique(event_id,branch_id));
create table if not exists result_players(result_id uuid references results(id) on delete cascade, player_id uuid references players(id), primary key(result_id,player_id));
create table if not exists adjustments(id uuid primary key default gen_random_uuid(), season_id uuid references seasons(id), branch_id uuid references branches(id), points int not null, reason text not null, created_by uuid references auth.users(id), created_at timestamptz default now());
create table if not exists announcements(id uuid primary key default gen_random_uuid(), season_id uuid references seasons(id), title text not null, body text not null, published boolean default true, created_by uuid references auth.users(id), created_at timestamptz default now());
create table if not exists activity_log(id uuid primary key default gen_random_uuid(), action text not null, actor uuid references auth.users(id), created_at timestamptz default now());
-- For the existing portal schema. Assign app_metadata.role = admin
-- through a trusted Supabase administrator before using authenticated writes.
do $permissions$
declare t text;
begin
  foreach t in array array['events','results','branches','seasons','players','result_players','adjustments','announcements','activity_log']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists "public read" on public.%I',t);
    execute format('create policy "public read" on public.%I for select using(true)',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select on public.%I to anon, authenticated',t);
    execute format('drop policy if exists "authenticated writes" on public.%I',t);
    execute format('drop policy if exists portal_admin on public.%I',t);
    execute format('grant insert, update, delete on public.%I to authenticated',t);
    execute format($policy$
      create policy portal_admin on public.%I for all to authenticated
      using ((auth.jwt()->'app_metadata'->>'role') = 'admin')
      with check ((auth.jwt()->'app_metadata'->>'role') = 'admin')
    $policy$,t);
  end loop;
end;
$permissions$;
drop policy if exists "public read" on public.announcements;
create policy "public read" on public.announcements for select using (published is true);
alter table public.seasons add column if not exists settings jsonb default '{}';
insert into public.seasons(name) select 'Current' where not exists(select from public.seasons where active);
insert into public.branches(code,name) values
('AIML','Artificial Intelligence and Machine Learning'),('AIDS','Artificial Intelligence and Data Science'),
('CSE','Computer Science and Engineering'),('ECE','Electronics and Communication Engineering'),
('Mech','Mechanical Engineering'),('MBA','Master of Business Administration') on conflict(code) do nothing;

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
   if not exists(select from result_players where result_id=rid) then raise exception 'Missing player'; end if;
 end loop;
 if i=0 then raise exception 'Missing placement'; end if;
 update events set status='Completed' where id=eid;
 insert into activity_log(action,actor) select 'Results saved: '||name,auth.uid() from events where id=eid;
end;
$results$;
grant execute on function public.portal_results(uuid,jsonb,jsonb) to authenticated;
commit;
