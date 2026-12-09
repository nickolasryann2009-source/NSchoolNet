-- Public signup: default Viewer role + hardening (additive/idempotent).
-- Does NOT change roles of existing users.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  status text not null default 'active' check (status in ('active', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='Users can view their own profile'
  ) then
    create policy "Users can view their own profile" on public.profiles
      for select to authenticated using (id = auth.uid());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='Managers can view all profiles'
  ) then
    create policy "Managers can view all profiles" on public.profiles
      for select to authenticated using (public.is_manager());
  end if;
end $$;

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Prevent self-escalation / cross-user profile edits.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if new.id <> auth.uid() then
    raise exception 'NS_FORBIDDEN: Você não pode alterar o perfil de outro usuário.';
  end if;
  if new.status is distinct from old.status then
    raise exception 'NS_FORBIDDEN: Você não pode alterar sua própria situação.';
  end if;
  new.created_at := old.created_at;
  new.id := old.id;
  return new;
end;
$$;
drop trigger if exists trg_profiles_no_escalation on public.profiles;
create trigger trg_profiles_no_escalation before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;

revoke insert, update, delete on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

-- Assign default Viewer role ("teacher") ONLY for new accounts with no existing role.
create or replace function public.netschool_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_full_name text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), '');
  insert into public.profiles (id, full_name)
  values (new.id, v_full_name)
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'teacher')
  on conflict (user_id) do nothing; -- never overwrite existing role

  return new;
end;
$$;
drop trigger if exists on_auth_user_created_netschool on auth.users;
create trigger on_auth_user_created_netschool
  after insert on auth.users
  for each row execute function public.netschool_handle_new_user();

-- Backfill profiles only (no role changes for existing users).
insert into public.profiles (id, full_name)
select u.id, nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', '')), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

do $$
begin
  if to_regprocedure('public.set_updated_at()') is not null
     and not exists (
       select 1 from pg_trigger where tgname='set_profiles_updated_at' and tgrelid='public.profiles'::regclass
     ) then
    create trigger set_profiles_updated_at before update on public.profiles
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- Admin RPCs (manager-only) for user management screen.
create or replace function public.admin_list_users()
returns table (id uuid, full_name text, email text, created_at timestamptz, email_confirmed_at timestamptz, status text, role text)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_manager() then
    raise exception 'NS_FORBIDDEN: Acesso restrito a administradores.';
  end if;
  return query
  select u.id, p.full_name, u.email::text, u.created_at, u.email_confirmed_at,
         coalesce(p.status,'active') as status, ur.role
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.user_roles ur on ur.user_id = u.id
  order by coalesce(p.created_at, u.created_at) desc;
end;
$$;

create or replace function public.admin_set_role(_user uuid, _role text)
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_active_managers int; v_target_role text;
begin
  if not public.is_manager() then raise exception 'NS_FORBIDDEN: Acesso restrito a administradores.'; end if;
  if _role not in ('manager','teacher') then raise exception 'NS_INVALID_ROLE: Perfil inválido.'; end if;
  select ur.role into v_target_role from public.user_roles ur where ur.user_id = _user;
  if v_target_role is null then raise exception 'NS_NOT_FOUND: Usuário sem perfil de acesso.'; end if;
  if v_target_role = 'manager' and _role <> 'manager' then
    select count(*) into v_active_managers
    from public.user_roles ur join public.profiles p on p.id = ur.user_id
    where ur.role='manager' and coalesce(p.status,'active')='active';
    if v_active_managers <= 1 then
      raise exception 'NS_LAST_MANAGER: O sistema deve manter ao menos um administrador ativo.';
    end if;
  end if;
  update public.user_roles set role = _role where user_id = _user;
end;
$$;

create or replace function public.admin_set_status(_user uuid, _status text)
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_role text; v_active_managers int;
begin
  if not public.is_manager() then raise exception 'NS_FORBIDDEN: Acesso restrito a administradores.'; end if;
  if _status not in ('active','blocked') then raise exception 'NS_INVALID_STATUS: Situação inválida.'; end if;
  if _user = auth.uid() then raise exception 'NS_SELF: Você não pode alterar sua própria situação.'; end if;
  select role into v_role from public.user_roles where user_id = _user;
  if v_role = 'manager' and _status = 'blocked' then
    select count(*) into v_active_managers
    from public.user_roles ur join public.profiles p on p.id = ur.user_id
    where ur.role='manager' and coalesce(p.status,'active')='active';
    if v_active_managers <= 1 then
      raise exception 'NS_LAST_MANAGER: O sistema deve manter ao menos um administrador ativo.';
    end if;
  end if;
  insert into public.profiles (id, status) values (_user, _status)
  on conflict (id) do update set status = excluded.status, updated_at = now();
end;
$$;

revoke all on function public.admin_list_users() from public;
revoke all on function public.admin_set_role(uuid, text) from public;
revoke all on function public.admin_set_status(uuid, text) from public;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_set_status(uuid, text) to authenticated;
