-- =====================================================================
-- PrintLedger · códigos QR dinámicos
-- Pegar completo en Supabase > SQL Editor > New query > Run.
-- Solo agrega cosas nuevas: no toca profiles ni app_data. Se puede correr
-- más de una vez sin perder códigos.
-- =====================================================================

-- Código corto que va impreso. Sin 0/O ni 1/l/i para poder leerlo a mano.
create or replace function public.new_qr_code()
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  alphabet constant text := '23456789abcdefghjkmnpqrstuvwxyz';
  bytes bytea;
  c text;
begin
  loop
    bytes := uuid_send(gen_random_uuid());
    c := '';
    for i in 0..5 loop
      c := c || substr(alphabet, 1 + get_byte(bytes, i) % length(alphabet), 1);
    end loop;
    c := c || substr(alphabet, 1 + get_byte(bytes, 15) % length(alphabet), 1);
    exit when not exists (select 1 from public.qr_codes q where q.code = c);
  end loop;
  return c;
end; $$;

create table if not exists public.qr_codes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code          text not null unique default public.new_qr_code(),
  batch         text not null default '' check (length(batch) <= 80),
  store_name    text not null default '' check (length(store_name) <= 120),
  notes         text not null default '' check (length(notes) <= 500),
  destination   text check (destination is null or (length(destination) <= 2000 and destination ~* '^https?://[^[:space:]]+$')),
  active        boolean not null default false,
  scan_count    bigint not null default 0,
  last_scan_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint qr_active_needs_destination check (not active or destination is not null)
);
create index if not exists qr_codes_user_idx on public.qr_codes (user_id, created_at desc);

-- Tope técnico por cuenta, para que nadie llene la base de datos.
create or replace function public.enforce_qr_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (
    select 1 from public.qr_codes q
    where q.user_id in (select distinct n.user_id from new_rows n)
    group by q.user_id having count(*) > 5000
  ) then
    raise exception 'QR_LIMIT';
  end if;
  return null;
end; $$;
drop trigger if exists qr_codes_limit on public.qr_codes;
create trigger qr_codes_limit after insert on public.qr_codes
  referencing new table as new_rows
  for each statement execute function public.enforce_qr_limit();

-- Seguridad: cada usuario solo ve y edita SUS códigos.
alter table public.qr_codes enable row level security;
drop policy if exists "qr propios (leer)" on public.qr_codes;
create policy "qr propios (leer)" on public.qr_codes for select using (auth.uid() = user_id);
drop policy if exists "qr propios (crear)" on public.qr_codes;
create policy "qr propios (crear)" on public.qr_codes for insert with check (auth.uid() = user_id);
drop policy if exists "qr propios (editar)" on public.qr_codes;
create policy "qr propios (editar)" on public.qr_codes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Un código activo no se puede borrar: primero hay que desactivarlo.
drop policy if exists "qr propios (borrar)" on public.qr_codes;
create policy "qr propios (borrar)" on public.qr_codes for delete using (auth.uid() = user_id and not active);

-- El código impreso y el contador no se pueden cambiar desde la app.
revoke all on public.qr_codes from anon, authenticated;
grant select, delete on public.qr_codes to authenticated;
grant insert (batch, store_name, notes, destination, active) on public.qr_codes to authenticated;
grant update (batch, store_name, notes, destination, active) on public.qr_codes to authenticated;
revoke execute on function public.new_qr_code() from public, anon;
grant execute on function public.new_qr_code() to authenticated;
revoke execute on function public.enforce_qr_limit() from public, anon, authenticated;

-- Lo que consulta el enlace /q/CODIGO al escanear. No revela el destino de
-- un código apagado ni de quién es.
create or replace function public.resolve_qr(p_code text, p_count boolean default true)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  r record;
begin
  select id, active, destination into r from public.qr_codes where code = lower(p_code);
  if not found then return json_build_object('status', 'unknown'); end if;
  if not r.active then return json_build_object('status', 'inactive'); end if;
  if p_count then
    update public.qr_codes set scan_count = scan_count + 1, last_scan_at = now() where id = r.id;
  end if;
  return json_build_object('status', 'ok', 'url', r.destination);
end; $$;
revoke execute on function public.resolve_qr(text, boolean) from public;
grant execute on function public.resolve_qr(text, boolean) to anon, authenticated;
