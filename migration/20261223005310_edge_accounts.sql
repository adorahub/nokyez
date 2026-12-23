-- Staff privileges depend on an explicitly bound identity, never just an email.
alter table innernokyes.staff add column if not exists auth_id uuid unique references auth.users(id) on delete restrict;
alter table innernokyes.staff add column if not exists auth_after bigint not null default 0;
alter table innernokyes.accounts add column if not exists auth_id uuid unique references auth.users(id) on delete set null;
create table public.nk_order_updates (
  id bigint generated always as identity primary key,
  recipient uuid not null references auth.users(id) on delete cascade,
  order_id integer not null, created_at timestamptz not null default now()
);
alter table public.nk_order_updates enable row level security;
revoke all on public.nk_order_updates from public,anon,authenticated;
grant select on public.nk_order_updates to authenticated;
create policy own_updates on public.nk_order_updates for select to authenticated using(recipient=(select auth.uid()));
create function innernokyes.notify_new_order() returns trigger language plpgsql set search_path='' as $$
begin
  if new.data::jsonb->'demo'='false'::jsonb then
    insert into public.nk_order_updates(recipient,order_id)
      select auth_id,new.id from innernokyes.staff where auth_id is not null and disabled=0 and must_change=0 and role in ('owner','admin','orders');
  end if;
  return new;
end;
$$;
revoke all on function innernokyes.notify_new_order() from public,anon,authenticated;
create trigger nk_new_order after insert on innernokyes.orders for each row execute function innernokyes.notify_new_order();
alter publication supabase_realtime add table public.nk_order_updates;
