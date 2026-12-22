-- Run once in the Supabase SQL editor. One table holds every synced row.
create sequence if not exists public.planner_rev;

create table if not exists public.planner_rows (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tbl text not null,
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  at bigint not null,
  rev bigint not null default nextval('public.planner_rev'),
  primary key (user_id, tbl, id)
);
create index if not exists planner_rows_rev on public.planner_rows (user_id, rev);

-- Every write gets a new, higher rev. Devices ask for "everything after the last rev I saw".
create or replace function public.planner_bump() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.rev := nextval('public.planner_rev');
  return new;
end $$;
drop trigger if exists planner_bump on public.planner_rows;
create trigger planner_bump before insert or update on public.planner_rows for each row execute function public.planner_bump();

-- Only the signed-in owner can see or change their rows.
alter table public.planner_rows enable row level security;
alter table public.planner_rows force row level security;
drop policy if exists "own rows" on public.planner_rows;
create policy "own rows" on public.planner_rows for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.planner_rows from anon;
grant select, insert, update, delete on public.planner_rows to authenticated;
grant usage on sequence public.planner_rev to authenticated;
