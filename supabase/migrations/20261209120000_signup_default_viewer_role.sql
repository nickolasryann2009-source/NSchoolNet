-- Cadastro de novas contas: perfil e papel padrão de visualização ("teacher").
-- Migração aditiva e idempotente: pode ser executada mais de uma vez, não apaga dados.
-- Aplicar no projeto Supabase usado pelo app (SQL Editor ou `supabase db push`).

-- 1) Papéis de acesso (mesmo formato já usado pelo app: manager | teacher).
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'teacher' check (role in ('manager', 'teacher'))
);

alter table public.user_roles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_roles'
      and policyname = 'Users can view their own role'
  ) then
    create policy "Users can view their own role"
      on public.user_roles for select to authenticated
      using (user_id = auth.uid());
  end if;
end $$;

grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

-- 2) Perfis (criada apenas se ainda não existir; nenhuma coluna existente é alterada).
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  status text not null default 'active' check (status in ('active', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Se a tabela já existia com outro formato, completa apenas o que falta.
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists status text not null default 'active';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Users can view their own profile'
  ) then
    create policy "Users can view their own profile"
      on public.profiles for select to authenticated
      using (id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Managers can view all profiles'
  ) then
    create policy "Managers can view all profiles"
      on public.profiles for select to authenticated
      using (
        exists (
          select 1 from public.user_roles ur
          where ur.user_id = auth.uid() and ur.role = 'manager'
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'Users can update their own profile'
  ) then
    create policy "Users can update their own profile"
      on public.profiles for update to authenticated
      using (id = auth.uid())
      with check (id = auth.uid());
  end if;
end $$;

grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;

do $$
begin
  if to_regprocedure('public.set_updated_at()') is not null
     and not exists (
       select 1 from pg_trigger
       where tgname = 't_upd' and tgrelid = 'public.profiles'::regclass
     ) then
    create trigger t_upd before update on public.profiles
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 3) Ao criar a conta em auth.users, cria o perfil (quando a tabela existir) e o
--    papel padrão de visualização. O prefixo "zz_" faz o gatilho rodar depois de
--    gatilhos de cadastro já existentes; ON CONFLICT preserva o papel que eles
--    tenham atribuído (ex.: primeiro administrador).
create or replace function public.netschool_default_viewer_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_has_full_name boolean;
begin
  v_full_name := nullif(new.raw_user_meta_data ->> 'full_name', '');

  if to_regclass('public.profiles') is not null then
    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles' and column_name = 'full_name'
    ) into v_has_full_name;

    begin
      if v_has_full_name then
        execute 'insert into public.profiles (id, full_name) values ($1, $2) on conflict (id) do nothing'
          using new.id, v_full_name;
      else
        execute 'insert into public.profiles (id) values ($1) on conflict (id) do nothing'
          using new.id;
      end if;
    exception when others then
      -- Não impede a criação da conta se o schema de perfis for diferente.
      raise warning 'netschool_default_viewer_role: perfil não criado para %: %', new.id, sqlerrm;
    end;
  end if;

  if to_regclass('public.user_roles') is not null then
    begin
      insert into public.user_roles (user_id, role)
      values (new.id, 'teacher')
      on conflict (user_id) do nothing;
    exception when others then
      raise warning 'netschool_default_viewer_role: papel não criado para %: %', new.id, sqlerrm;
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists zz_netschool_default_viewer_role on auth.users;

create trigger zz_netschool_default_viewer_role
  after insert on auth.users
  for each row execute function public.netschool_default_viewer_role();

-- 4) Preenche o perfil das contas que já existiam (só cria o que falta, não apaga nada).
insert into public.profiles (id, full_name)
select u.id, nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 5) Opcional: dar acesso de visualização a contas antigas que ficaram sem papel.
--    Descomente as 5 linhas abaixo APENAS se quiser liberar o login dessas contas.
-- insert into public.user_roles (user_id, role)
-- select u.id, 'teacher'
-- from auth.users u
-- where u.email_confirmed_at is not null
--   and not exists (select 1 from public.user_roles r where r.user_id = u.id);

