
-- ZYVORA shared database
-- Initial schema for customers, captains and rides.

create extension if not exists pgcrypto;

-- Customer and captain account details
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

create table if not exists public.captain_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'approved', 'rejected')),
  is_online boolean not null default false,
  vehicle_type text
    check (vehicle_type in ('Bike', 'Auto', 'Cab')),
  vehicle_number text,
  license_number text,
  current_latitude double precision,
  current_longitude double precision,
  created_at timestamptz not null default now()
);

-- Ride bookings
create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  captain_id uuid references public.profiles(id),
  ride_type text not null
    check (ride_type in ('Bike', 'Auto', 'Cab')),
  pickup_address text not null,
  drop_address text not null,
  pickup_latitude double precision,
  pickup_longitude double precision,
  drop_latitude double precision,
  drop_longitude double precision,
  estimated_fare numeric(10,2),
  final_fare numeric(10,2),
  status text not null default 'requested'
    check (status in (
      'requested',
      'accepted',
      'arriving',
      'started',
      'completed',
      'cancelled'
    )),
  requested_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz
);

-- Payments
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

-- Ride ratings and reviews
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

-- Support requests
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

-- Admin role check
create or replace function public.is_zyvora_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Automatically create a customer profile after signup
create or replace function public.handle_new_zyvora_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_zyvora_user_created on auth.users;

create trigger on_zyvora_user_created
after insert on auth.users
for each row execute procedure public.handle_new_zyvora_user();

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.captain_profiles enable row level security;
alter table public.rides enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.support_tickets enable row level security;

-- Profiles: users can read and update their own profile.
create policy "Users read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_zyvora_admin());

create policy "Users update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid() and role <> 'admin')
with check (id = auth.uid() and role <> 'admin');

create policy "Admins manage profiles"
on public.profiles for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Captain profiles
create policy "Captains read own captain profile"
on public.captain_profiles for select
to authenticated
using (id = auth.uid() or public.is_zyvora_admin());

create policy "Captains create own captain profile"
on public.captain_profiles for insert
to authenticated
with check (id = auth.uid());

create policy "Captains update own availability"
on public.captain_profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Admins manage captain profiles"
on public.captain_profiles for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Rides
create policy "Customers create rides"
on public.rides for insert
to authenticated
with check (customer_id = auth.uid());

create policy "Users view their rides"
on public.rides for select
to authenticated
using (
  customer_id = auth.uid()
  or captain_id = auth.uid()
  or public.is_zyvora_admin()
);

create policy "Admins manage rides"
on public.rides for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Payments
create policy "Users view their payments"
on public.payments for select
to authenticated
using (
  customer_id = auth.uid()
  or captain_id = auth.uid()
  or public.is_zyvora_admin()
);

create policy "Admins manage payments"
on public.payments for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Reviews
create policy "Customers create ride reviews"
on public.reviews for insert
to authenticated
with check (customer_id = auth.uid());

create policy "Users view ride reviews"
on public.reviews for select
to authenticated
using (
  customer_id = auth.uid()
  or captain_id = auth.uid()
  or public.is_zyvora_admin()
);

create policy "Admins manage reviews"
on public.reviews for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Support
create policy "Users create support tickets"
on public.support_tickets for insert
to authenticated
with check (user_id = auth.uid());

create policy "Users view own support tickets"
on public.support_tickets for select
to authenticated
using (user_id = auth.uid() or public.is_zyvora_admin());

create policy "Admins manage support tickets"
on public.support_tickets for all
to authenticated
using (public.is_zyvora_admin())
with check (public.is_zyvora_admin());

-- Helpful indexes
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
