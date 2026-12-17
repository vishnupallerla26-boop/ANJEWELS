-- Automatically assign role 'customer' in public.profiles on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    'customer'::public.user_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any existing auth.users missing a profile row as customer
insert into public.profiles (id, full_name, role)
select
  id,
  split_part(coalesce(email, ''), '@', 1),
  'customer'::public.user_role
from auth.users
on conflict (id) do nothing;

-- Least-privilege grants & RLS policies for public.profiles
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles own insert customer" on public.profiles;
create policy "profiles own insert customer"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid() and role = 'customer'::public.user_role);

drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and (
      role = (select p.role from public.profiles p where p.id = auth.uid())
      or public.is_admin()
    )
  );
