-- =====================================================================
-- Tridex · Gestor 3D en la nube — esquema de base de datos (Supabase)
-- Pegar completo en Supabase > SQL Editor > New query > Run.
-- =====================================================================

-- 1) Perfil y suscripción de cada usuario -----------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  email             text,
  plan              text not null default 'free' check (plan in ('free','pro','taller')),
  sub_status        text,                 -- on_trial | active | past_due | paused | unpaid | cancelled | expired
  sub_id            text,                 -- id de la suscripción en Lemon Squeezy
  customer_id       text,                 -- id del cliente en Lemon Squeezy
  renews_at         timestamptz,
  ends_at           timestamptz,
  portal_url        text,                 -- enlace para que el cliente gestione/cancele su plan
  trial_ends_at     timestamptz default (now() + interval '14 days'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 2) Datos del taller (inventario, pedidos, clientes, gastos...) --------
--    Se guarda el mismo objeto que usaba el gestor HTML, pero en la nube.
create table if not exists public.app_data (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- 3) Plan efectivo: lo que el usuario puede usar HOY -------------------
create or replace function public.effective_plan(uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p.sub_status in ('active','on_trial','past_due') then p.plan
    when p.sub_status = 'cancelled' and p.ends_at > now() then p.plan
    when p.trial_ends_at > now() then 'pro'          -- prueba gratis sin tarjeta
    else 'free'
  end
  from public.profiles p where p.id = uid;
$$;

-- 4) Crear el perfil automáticamente al registrarse --------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5) Límites del plan Gratis, verificados en el servidor ---------------
--    (aunque alguien modifique el código del navegador, no puede saltarlos)
create or replace function public.enforce_plan_limits()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_plan text := coalesce(public.effective_plan(new.user_id), 'free');
  month_start text := to_char(date_trunc('month', now()), 'YYYY-MM-DD');
  new_month_orders int; old_month_orders int := 0;
  new_printers int; old_printers int := 0;
  max_orders int; max_printers int;
begin
  if octet_length(new.data::text) > 5 * 1024 * 1024 then
    raise exception 'DATA_TOO_LARGE';
  end if;

  max_orders   := case v_plan when 'free' then 15 else 1000000 end;
  max_printers := case v_plan when 'free' then 1 when 'pro' then 3 else 1000000 end;

  select count(*) into new_month_orders
    from jsonb_array_elements(coalesce(new.data->'orders','[]'::jsonb)) o
    where o->>'date' >= month_start;
  new_printers := jsonb_array_length(coalesce(new.data->'printers','[]'::jsonb));

  if tg_op = 'UPDATE' then
    select count(*) into old_month_orders
      from jsonb_array_elements(coalesce(old.data->'orders','[]'::jsonb)) o
      where o->>'date' >= month_start;
    old_printers := jsonb_array_length(coalesce(old.data->'printers','[]'::jsonb));
  end if;

  -- Solo se bloquea si el usuario AUMENTA por encima del límite
  -- (quien baja de plan no pierde ni se le bloquean sus datos anteriores).
  if new_month_orders > max_orders and new_month_orders > old_month_orders then
    raise exception 'PLAN_LIMIT_ORDERS';
  end if;
  if new_printers > max_printers and new_printers > old_printers then
    raise exception 'PLAN_LIMIT_PRINTERS';
  end if;

  new.updated_at := now();
  return new;
end; $$;

drop trigger if exists app_data_limits on public.app_data;
create trigger app_data_limits before insert or update on public.app_data
  for each row execute function public.enforce_plan_limits();

-- 6) Seguridad: cada usuario solo ve y edita SUS datos -----------------
alter table public.profiles enable row level security;
alter table public.app_data enable row level security;

drop policy if exists "perfil propio (leer)" on public.profiles;
create policy "perfil propio (leer)" on public.profiles
  for select using (auth.uid() = id);
-- No hay política de UPDATE en profiles: el plan solo lo cambia el webhook de pagos.

drop policy if exists "datos propios (leer)" on public.app_data;
create policy "datos propios (leer)" on public.app_data
  for select using (auth.uid() = user_id);
drop policy if exists "datos propios (crear)" on public.app_data;
create policy "datos propios (crear)" on public.app_data
  for insert with check (auth.uid() = user_id);
drop policy if exists "datos propios (editar)" on public.app_data;
create policy "datos propios (editar)" on public.app_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Permisos explícitos para la API (por si el proyecto no los da automáticamente)
grant usage on schema public to authenticated;
grant select, insert, update on public.app_data to authenticated;
grant select on public.profiles to authenticated;
-- Webhooks de pago (Edge Functions con service_role) actualizan el plan.
grant usage on schema public to service_role;
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.app_data to service_role;
revoke all on public.app_data from anon;
revoke all on public.profiles from anon;

-- 7) Vista cómoda para la app: plan actual + días de prueba -------------
create or replace function public.my_account()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'email', p.email,
    'plan', p.plan,
    'effective_plan', public.effective_plan(p.id),
    'sub_status', p.sub_status,
    'renews_at', p.renews_at,
    'ends_at', p.ends_at,
    'trial_ends_at', p.trial_ends_at,
    'portal_url', p.portal_url
  ) from public.profiles p where p.id = auth.uid();
$$;
grant execute on function public.my_account() to authenticated;
revoke execute on function public.effective_plan(uuid) from public, anon, authenticated;
