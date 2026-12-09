-- Cadastro de novas contas: perfil + cargo Visualizador ("teacher").
-- Migração aditiva e idempotente. Não apaga dados e NÃO altera cargos existentes.
-- Aplicar no projeto Supabase usado pelo app (SQL Editor ou `supabase db push`).

-- 1) Estrutura existente. Cria apenas o que faltar; nunca substitui as tabelas.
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

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'teacher' check (role in ('manager', 'teacher'))
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

-- 2) Políticas de leitura. Não existe política de INSERT em profiles/user_roles:
--    o cadastro legítimo é feito pelo gatilho SECURITY DEFINER abaixo, que roda
--    como owner das tabelas e por isso não depende de RLS.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Users can view their own profile'
  ) then
    create policy "Users can view their own profile" on public.profiles
      for select to authenticated using (id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Managers can view all profiles'
  ) then
    create policy "Managers can view all profiles" on public.profiles
      for select to authenticated using (public.is_manager());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_roles'
      and policyname = 'Users can view their own role'
  ) then
    create policy "Users can view their own role" on public.user_roles
      for select to authenticated using (user_id = auth.uid());
  end if;
end $$;

-- 3) Privilégios mínimos: usuários autenticados só leem o próprio perfil/cargo.
--    INSERT/UPDATE/DELETE continuam reservados ao service_role e ao gatilho.
revoke all on public.profiles from anon;
revoke all on public.user_roles from anon;

revoke insert, update, delete, truncate, references, trigger on public.profiles from authenticated;
revoke insert, update, delete, truncate, references, trigger on public.user_roles from authenticated;

grant select on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant all on public.profiles to service_role;
grant all on public.user_roles to service_role;

-- 4) Impede que o próprio usuário altere situação ou troque o id do perfil.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- service_role / SQL editor (sem auth.uid()) e administradores (RPCs
  -- admin_set_status/admin_set_role) podem corrigir dados.
  if auth.uid() is null or public.is_manager() then
    new.created_at := old.created_at;
    new.id := old.id;
    return new;
  end if;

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

revoke all on function public.prevent_profile_privilege_escalation() from public;
revoke all on function public.prevent_profile_privilege_escalation() from anon, authenticated;

drop trigger if exists trg_profiles_no_escalation on public.profiles;
create trigger trg_profiles_no_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 5) Gatilho único de cadastro: cria o perfil com o nome informado e atribui
--    o cargo Visualizador ("teacher") apenas quando ainda não existe cargo.
--    Nunca sobrescreve um cargo existente (preserva administradores).
create or replace function public.netschool_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_full_name text;
begin
  v_full_name := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  )), '');

  begin
    insert into public.profiles (id, full_name, status)
    values (new.id, v_full_name, 'active')
    on conflict (id) do update
      set full_name = coalesce(public.profiles.full_name, excluded.full_name),
          updated_at = now();
  exception when others then
    raise warning 'netschool_handle_new_user: falha ao criar perfil para % (%): %',
      new.id, sqlstate, sqlerrm;
    raise exception 'NS_PROFILE_CREATE_FAILED: não foi possível criar o perfil do usuário.'
      using errcode = 'P0001', detail = sqlerrm;
  end;

  -- Login anônimo (se algum dia habilitado) não recebe cargo de visualizador.
  if coalesce(new.is_anonymous, false) then
    return new;
  end if;

  begin
    insert into public.user_roles (user_id, role)
    values (new.id, 'teacher')
    on conflict (user_id) do nothing;
  exception when others then
    raise warning 'netschool_handle_new_user: falha ao atribuir cargo para % (%): %',
      new.id, sqlstate, sqlerrm;
    raise exception 'NS_ROLE_ASSIGN_FAILED: não foi possível atribuir o cargo inicial.'
      using errcode = 'P0001', detail = sqlerrm;
  end;

  return new;
end;
$$;

revoke all on function public.netschool_handle_new_user() from public;
revoke all on function public.netschool_handle_new_user() from anon, authenticated;

-- Remove o gatilho duplicado de uma migração anterior, caso exista. A função
-- nova acima já faz o mesmo trabalho e evita dois INSERTs por cadastro.
drop trigger if exists zz_netschool_default_viewer_role on auth.users;
drop function if exists public.netschool_default_viewer_role();

drop trigger if exists on_auth_user_created_netschool on auth.users;
create trigger on_auth_user_created_netschool
  after insert on auth.users
  for each row execute function public.netschool_handle_new_user();

-- 6) Corrige contas existentes sem perfil (não altera perfis já existentes).
insert into public.profiles (id, full_name, status)
select
  u.id,
  nullif(trim(coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    ''
  )), ''),
  'active'
from auth.users u
where u.deleted_at is null
  and not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- Preenche apenas nomes ausentes, usando o nome informado no cadastro.
update public.profiles p
set full_name = nullif(trim(coalesce(
      u.raw_user_meta_data ->> 'full_name',
      u.raw_user_meta_data ->> 'name',
      ''
    )), ''),
    updated_at = now()
from auth.users u
where p.id = u.id
  and p.full_name is null
  and u.deleted_at is null
  and nullif(trim(coalesce(
        u.raw_user_meta_data ->> 'full_name',
        u.raw_user_meta_data ->> 'name',
        ''
      )), '') is not null;

-- 7) Corrige contas existentes sem cargo. Atribui SOMENTE "teacher" (Visualizador)
--    e nunca altera quem já é manager/teacher.
insert into public.user_roles (user_id, role)
select u.id, 'teacher'
from auth.users u
where u.deleted_at is null
  and coalesce(u.is_anonymous, false) = false
  and not exists (select 1 from public.user_roles r where r.user_id = u.id)
on conflict (user_id) do nothing;

comment on function public.netschool_handle_new_user() is
  'Cria o perfil e atribui o cargo Visualizador (teacher) no cadastro. Nunca sobrescreve cargo existente.';
