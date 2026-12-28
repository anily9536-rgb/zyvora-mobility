
-- ZYVORA SECURE DATABASE SCHEMA
-- Initial secure version

create extension if not exists pgcrypto;

-- 1. USER PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text unique,
  email text,
  role text not null default 'customer'
    check (role in ('customer', 'captain', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. CAPTAIN PROFILES
create table if not exists public.captain_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'approved', 'rejected')),
  is_online boolean not null default false,
  vehicle_type text check (vehicle_type in ('Bike', 'Auto', 'Cab')),
  vehicle_number text,
  license_number text,
  current_latitude double precision,
  current_longitude double precision,
  created_at timestamptz not null default now()
);

-- 3. RIDES
create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  captain_id uuid references public.profiles(id),
  ride_type text not null check (ride_type in ('Bike', 'Auto', 'Cab')),
  pickup_address text not null,
  drop_address text not null,
  pickup_latitude double precision,
  pickup_longitude double precision,
  drop_latitude double precision,
  drop_longitude double precision,
  estimated_fare numeric(10,2) check (estimated_fare is null or estimated_fare >= 0),
  final_fare numeric(10,2) check (final_fare is null or final_fare >= 0),
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'arriving', 'started', 'completed', 'cancelled')),
  requested_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz
);

-- 4. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null unique references public.rides(id),
  customer_id uuid not null references public.profiles(id),
  captain_id uuid references public.profiles(id),
  amount numeric(10,2) not null check (amount >= 0),
  payment_method text not null default 'cash'
    check (payment_method in ('cash', 'online')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  provider_reference text,
  created_at timestamptz not null default now()
);

-- 5. REVIEWS
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id),
  customer_id uuid not null references public.profiles(id),
  captain_id uuid not null references public.profiles(id),
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (ride_id, customer_id)
);

-- 6. SUPPORT TICKETS
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  ride_id uuid references public.rides(id),
  subject text not null,
  message text not null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

-- 7. ADMIN CHECK FUNCTION
create or replace function public.is_zyvora_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_zyvora_admin() from public;
grant execute on function public.is_zyvora_admin() to authenticated;

-- 8. AUTO CREATE CUSTOMER PROFILE
create or replace function public.handle_new_zyvora_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    'customer'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_zyvora_user_created on auth.users;

create trigger on_zyvora_user_created
after insert on auth.users
for each row execute procedure public.handle_new_zyvora_user();

-- 9. ENABLE RLS
alter table public.profiles enable row level security;
alter table public.captain_profiles enable row level security;
alter table public.rides enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.support_tickets enable row level security;

-- 10. REMOVE OLD POLICIES
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Admins manage profiles" on public.profiles;

drop policy if exists "Captains read own captain profile" on public.captain_profiles;
drop policy if exists "Captains create own captain profile" on public.captain_profiles;
drop policy if exists "Captains update own availability" on public.captain_profiles;
drop policy if exists "Admins manage captain profiles" on public.captain_profiles;

drop policy if exists "Customers create rides" on public.rides;
drop policy if exists "Users view their rides" on public.rides;
drop policy if exists "Admins manage rides" on public.rides;

drop policy if exists "Users view their payments" on public.payments;
drop policy if exists "Admins manage payments" on public.payments;

drop policy if exists "Customers create ride reviews" on public.reviews;
drop policy if exists "Users view ride reviews" on public.reviews;
drop policy if exists "Admins manage reviews" on public.reviews;

drop policy if exists "Users create support tickets" on public.support_tickets;
drop policy if exists "Users view own support tickets" on public.support_tickets;
drop policy if exists "Admins manage support tickets" on public.support_tickets;

-- 11. PROFILES POLICIES
create policy "profile_read_own_or_admin"
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or public.is_zyvora_admin());

create policy "profile_update_own"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- 12. CAPTAIN POLICIES
create policy "captain_read_own_or_admin"
on public.captain_profiles for select
to authenticated
using (id = (select auth.uid()) or public.is_zyvora_admin());

create policy "captain_create_pending_profile"
on public.captain_profiles for insert
to authenticated
with check (
  id = (select auth.uid())
  and verification_status = 'pending'
  and is_online = false
);

create policy "captain_admin_manage"
on public.captain_profiles for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- 13. RIDE POLICIES
create policy "ride_customer_create"
on public.rides for insert
to authenticated
with check (
  customer_id = (select auth.uid())
  and captain_id is null
  and status = 'requested'
);

create policy "ride_read_participants_or_admin"
on public.rides for select
to authenticated
using (
  customer_id = (select auth.uid())
  or captain_id = (select auth.uid())
  or public.is_zyvora_admin()
);

create policy "ride_admin_manage"
on public.rides for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- 14. PAYMENT POLICIES
create policy "payment_read_own_or_admin"
on public.payments for select
to authenticated
using (
  customer_id = (select auth.uid())
  or captain_id = (select auth.uid())
  or public.is_zyvora_admin()
);

-- No direct customer/captain payment insert or update.
-- Trusted backend/webhook will write payment records.

-- 15. REVIEW POLICIES
create policy "review_read_participants_or_admin"
on public.reviews for select
to authenticated
using (
  customer_id = (select auth.uid())
  or captain_id = (select auth.uid())
  or public.is_zyvora_admin()
);

create policy "review_customer_completed_ride"
on public.reviews for insert
to authenticated
with check (
  customer_id = (select auth.uid())
  and exists (
    select 1
    from public.rides r
    where r.id = ride_id
      and r.customer_id = (select auth.uid())
      and r.captain_id = reviews.captain_id
      and r.status = 'completed'
  )
);

-- 16. SUPPORT POLICIES
create policy "support_create_own"
on public.support_tickets for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "support_read_own_or_admin"
on public.support_tickets for select
to authenticated
using (
  user_id = (select auth.uid())
  or public.is_zyvora_admin()
);

create policy "support_admin_manage"
on public.support_tickets for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- 17. DATABASE PERMISSIONS
grant usage on schema public to authenticated;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke all on public.captain_profiles from anon, authenticated;
grant select, insert on public.captain_profiles to authenticated;
grant update, delete on public.captain_profiles to authenticated;

revoke all on public.rides from anon, authenticated;
grant select, insert, update, delete on public.rides to authenticated;

revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;

revoke all on public.reviews from anon, authenticated;
grant select, insert on public.reviews to authenticated;

revoke all on public.support_tickets from anon, authenticated;
grant select, insert, update, delete on public.support_tickets to authenticated;

-- 18. INDEXES
create index if not exists rides_customer_id_idx
on public.rides(customer_id);

create index if not exists rides_captain_id_idx
on public.rides(captain_id);

create index if not exists rides_status_idx
on public.rides(status);

create index if not exists captain_online_idx
on public.captain_profiles(is_online, verification_status);

create index if not exists payments_customer_id_idx
on public.payments(customer_id);

create index if not exists support_user_id_idx
on public.support_tickets(user_id);
