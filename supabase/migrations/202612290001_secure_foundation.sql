-- GIRMAIC CAMS shared secure foundation
-- Apply through Supabase SQL Editor or Supabase CLI migrations.
-- This migration deliberately separates Customs and Workforce data by tenant and module.

create extension if not exists pgcrypto;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  status text not null default 'active' check (status in ('active','suspended','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or length(display_name) <= 160),
  preferred_language text not null default 'en' check (preferred_language in ('en','am')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'tenant_admin','customs_supervisor','customs_officer','customs_read_only',
    'workforce_supervisor','workforce_officer','workforce_read_only','auditor'
  )),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id, role)
);
create index if not exists tenant_memberships_user_tenant_idx
  on public.tenant_memberships(user_id, tenant_id) where active;

create or replace function public.is_tenant_member(p_tenant_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.tenant_memberships m
    where m.tenant_id = p_tenant_id and m.user_id = auth.uid() and m.active
  );
$$;

create or replace function public.has_tenant_role(p_tenant_id uuid, p_roles text[])
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.tenant_memberships m
    where m.tenant_id = p_tenant_id and m.user_id = auth.uid()
      and m.active and m.role = any(p_roles)
  );
$$;

create table if not exists public.customs_cases (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  case_reference text not null check (length(trim(case_reference)) between 1 and 80),
  title text not null check (length(trim(title)) between 2 and 240),
  description text check (description is null or length(description) <= 10000),
  status text not null default 'draft' check (status in
    ('draft','submitted','under_review','action_required','approved','rejected','closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, case_reference)
);
create index if not exists customs_cases_tenant_status_idx
  on public.customs_cases(tenant_id, status, updated_at desc);

create table if not exists public.workforce_shifts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  shift_name text not null check (length(trim(shift_name)) between 1 and 120),
  department text check (department is null or length(department) <= 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists workforce_shifts_tenant_start_idx
  on public.workforce_shifts(tenant_id, starts_at);

create table if not exists public.workforce_checkins (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  shift_id uuid references public.workforce_shifts(id) on delete set null,
  staff_reference text not null check (length(trim(staff_reference)) between 1 and 80),
  event_type text not null check (event_type in ('check_in','check_out','supervisor_exception')),
  occurred_at timestamptz not null default now(),
  note text check (note is null or length(note) <= 2000),
  recorded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists workforce_checkins_tenant_time_idx
  on public.workforce_checkins(tenant_id, occurred_at desc);

-- A check-in may only reference a shift belonging to the same tenant.
create or replace function public.enforce_checkin_shift_tenant()
returns trigger language plpgsql
set search_path = public
as $
begin
  if new.shift_id is not null and not exists (
    select 1 from public.workforce_shifts s
    where s.id = new.shift_id and s.tenant_id = new.tenant_id
  ) then
    raise exception 'Shift does not belong to the check-in tenant';
  end if;
  return new;
end;
$;

drop trigger if exists workforce_checkins_shift_tenant on public.workforce_checkins;
create trigger workforce_checkins_shift_tenant
before insert or update of tenant_id, shift_id on public.workforce_checkins
for each row execute function public.enforce_checkin_shift_tenant();

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  module text not null check (module in ('customs','workforce','platform')),
  action text not null check (length(trim(action)) between 1 and 120),
  resource_type text not null check (length(trim(resource_type)) between 1 and 80),
  resource_id text check (resource_id is null or length(resource_id) <= 120),
  actor_user_id uuid not null default auth.uid() references auth.users(id),
  metadata jsonb not null default '{}'::jsonb check (pg_column_size(metadata) <= 8192),
  occurred_at timestamptz not null default now(),
  check (actor_user_id = auth.uid())
);
create index if not exists audit_events_tenant_time_idx
  on public.audit_events(tenant_id, occurred_at desc);

-- updated_at is maintained by the database, not trusted to clients.
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;

-- Tenant ownership and original creator are immutable after record creation.
create or replace function public.prevent_tenant_or_creator_change()
returns trigger language plpgsql set search_path = public
as $$
begin
  if new.tenant_id is distinct from old.tenant_id
     or new.created_by is distinct from old.created_by then
    raise exception 'Tenant ownership and record creator cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists customs_cases_immutable_owner on public.customs_cases;
create trigger customs_cases_immutable_owner before update on public.customs_cases
for each row execute function public.prevent_tenant_or_creator_change();
drop trigger if exists workforce_shifts_immutable_owner on public.workforce_shifts;
create trigger workforce_shifts_immutable_owner before update on public.workforce_shifts
for each row execute function public.prevent_tenant_or_creator_change();

drop trigger if exists user_profiles_updated_at on public.user_profiles;
create trigger user_profiles_updated_at before update on public.user_profiles
for each row execute function public.set_updated_at();
drop trigger if exists customs_cases_updated_at on public.customs_cases;
create trigger customs_cases_updated_at before update on public.customs_cases
for each row execute function public.set_updated_at();

-- Create a minimal profile after Supabase Auth creates a user.
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.user_profiles(user_id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data->>'full_name',''),160),''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

alter table public.tenants enable row level security;
alter table public.user_profiles enable row level security;
alter table public.tenant_memberships enable row level security;
alter table public.customs_cases enable row level security;
alter table public.workforce_shifts enable row level security;
alter table public.workforce_checkins enable row level security;
alter table public.audit_events enable row level security;

create policy "members can view their tenants" on public.tenants
for select to authenticated using (public.is_tenant_member(id));
create policy "users can view own profile" on public.user_profiles
for select to authenticated using (user_id = auth.uid());
create policy "users can update own profile" on public.user_profiles
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members can view tenant memberships" on public.tenant_memberships
for select to authenticated using (public.is_tenant_member(tenant_id));

create policy "customs roles can read cases" on public.customs_cases
for select to authenticated using (
  public.has_tenant_role(tenant_id, array['tenant_admin','customs_supervisor','customs_officer','customs_read_only','auditor'])
);
create policy "customs operators can create cases" on public.customs_cases
for insert to authenticated with check (
  created_by = auth.uid() and
  public.has_tenant_role(tenant_id, array['tenant_admin','customs_supervisor','customs_officer'])
);
create policy "customs supervisors can update cases" on public.customs_cases
for update to authenticated using (
  public.has_tenant_role(tenant_id, array['tenant_admin','customs_supervisor'])
) with check (
  public.has_tenant_role(tenant_id, array['tenant_admin','customs_supervisor'])
);

create policy "workforce roles can read shifts" on public.workforce_shifts
for select to authenticated using (
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor','workforce_officer','workforce_read_only','auditor'])
);
create policy "workforce supervisors can create shifts" on public.workforce_shifts
for insert to authenticated with check (
  created_by = auth.uid() and
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor'])
);
create policy "workforce supervisors can update shifts" on public.workforce_shifts
for update to authenticated using (
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor'])
) with check (
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor'])
);
create policy "workforce roles can read checkins" on public.workforce_checkins
for select to authenticated using (
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor','workforce_officer','workforce_read_only','auditor'])
);
create policy "workforce operators can record checkins" on public.workforce_checkins
for insert to authenticated with check (
  recorded_by = auth.uid() and
  public.has_tenant_role(tenant_id, array['tenant_admin','workforce_supervisor','workforce_officer'])
);

create policy "tenant members can read audit events" on public.audit_events
for select to authenticated using (public.is_tenant_member(tenant_id));
create policy "module roles can append audit events" on public.audit_events
for insert to authenticated with check (
  actor_user_id = auth.uid() and (
    (module = 'customs' and public.has_tenant_role(tenant_id,
      array['tenant_admin','customs_supervisor','customs_officer'])) or
    (module = 'workforce' and public.has_tenant_role(tenant_id,
      array['tenant_admin','workforce_supervisor','workforce_officer'])) or
    (module = 'platform' and public.has_tenant_role(tenant_id,
      array['tenant_admin']))
  )
);

-- Prevent authenticated clients from changing or deleting audit history.
revoke update, delete, truncate on public.audit_events from anon, authenticated;
revoke all on public.tenant_memberships from anon, authenticated;
grant select on public.tenant_memberships to authenticated;
grant select on public.tenants, public.user_profiles, public.customs_cases,
  public.workforce_shifts, public.workforce_checkins, public.audit_events to authenticated;
grant insert, update on public.user_profiles to authenticated;
grant insert, update on public.customs_cases to authenticated;
grant insert, select on public.workforce_checkins to authenticated;
grant insert, update, select on public.workforce_shifts to authenticated;
grant insert, select on public.audit_events to authenticated;

-- Tenant provisioning and membership assignment must be performed by a trusted
-- operator/service-role workflow, never by an untrusted browser client.
