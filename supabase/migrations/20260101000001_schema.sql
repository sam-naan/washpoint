-- WASHPOINT core schema
create extension if not exists postgis;
create extension if not exists pgcrypto;

create type public.user_role as enum ('USER','BUSINESS_OWNER','ADMIN');
create type public.verification_status as enum ('PENDING','VERIFIED','REJECTED','SUSPENDED');
create type public.washroom_category as enum ('PUBLIC_TOILET','HOTEL','RESTAURANT','DHABA','PETROL_PUMP','HIGHWAY_RESTAURANT','OTHER');
create type public.entry_type as enum ('FREE','PAID','CUSTOMER_ONLY','PUBLIC');
create type public.availability_status as enum ('AVAILABLE','TEMPORARILY_UNAVAILABLE','CLOSED','MAINTENANCE');
create type public.facility_availability as enum ('AVAILABLE','UNAVAILABLE','NOT_VERIFIED');
create type public.facility_type as enum ('SEPARATE_GENDER','RUNNING_WATER','HANDWASHING','WHEELCHAIR_ACCESSIBLE','BABY_CHANGING','SANITARY_PRODUCTS','DRINKING_WATER','PARKING','WOMEN_FRIENDLY');
create type public.moderation_status as enum ('PENDING','APPROVED','REJECTED');
create type public.report_type as enum ('INCORRECT_LOCATION','DIRTY_FACILITY','CLOSED_WASHROOM','FAKE_REVIEW','MISLEADING_INFORMATION','INAPPROPRIATE_PHOTO','OUTDATED_INFORMATION');
create type public.report_status as enum ('OPEN','IN_REVIEW','RESOLVED','DISMISSED');
create type public.data_source as enum ('OSM','BUSINESS','COMMUNITY','ADMIN','DEMO');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text check (phone is null or phone ~ '^[0-9+() -]{7,20}$'),
  avatar_url text,
  role public.user_role not null default 'USER',
  preferred_language text not null default 'en',
  accessibility_preferences jsonb not null default '{}'::jsonb,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 120),
  owner_name text,
  category public.washroom_category not null,
  description text,
  phone text,
  email text,
  address text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  verification_status public.verification_status not null default 'PENDING',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index businesses_owner_idx on public.businesses(owner_id);

create table public.washrooms (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete set null,
  submitted_by uuid references public.profiles(id) on delete set null,
  name text not null check (char_length(name) between 2 and 140),
  category public.washroom_category not null,
  description text,
  address text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  geog geography(point,4326) generated always as (st_setsrid(st_makepoint(longitude, latitude),4326)::geography) stored,
  phone text,
  entry_type public.entry_type not null default 'CUSTOMER_ONLY',
  entry_fee numeric(8,2) not null default 0 check (entry_fee >= 0),
  access_notes text,
  opening_hours jsonb not null default '{"always_open":false,"days":{}}'::jsonb,
  availability_status public.availability_status not null default 'AVAILABLE',
  availability_updated_at timestamptz not null default now(),
  cleanliness_rating numeric(3,2) check (cleanliness_rating between 1 and 5),   -- avg of APPROVED reviews (trigger-maintained)
  maintenance_rating numeric(3,2),
  water_rating numeric(3,2),
  review_count integer not null default 0,
  official_cleanliness smallint check (official_cleanliness between 1 and 5),   -- set by admin inspection only
  verification_status public.verification_status not null default 'PENDING',
  source public.data_source not null default 'COMMUNITY',
  is_demo boolean not null default false,
  view_count integer not null default 0,
  last_verified_at timestamptz,
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint paid_has_fee check (entry_type <> 'PAID' or entry_fee > 0)
);
create index washrooms_geog_idx on public.washrooms using gist (geog);
create index washrooms_status_idx on public.washrooms(verification_status);
create index washrooms_business_idx on public.washrooms(business_id);
create index washrooms_category_idx on public.washrooms(category);

create table public.washroom_facilities (
  id uuid primary key default gen_random_uuid(),
  washroom_id uuid not null references public.washrooms(id) on delete cascade,
  facility_type public.facility_type not null,
  availability_status public.facility_availability not null default 'NOT_VERIFIED',
  notes text,
  unique (washroom_id, facility_type)
);

create table public.washroom_images (
  id uuid primary key default gen_random_uuid(),
  washroom_id uuid not null references public.washrooms(id) on delete cascade,
  image_url text not null,
  storage_path text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index washroom_images_w_idx on public.washroom_images(washroom_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  washroom_id uuid not null references public.washrooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  cleanliness_rating smallint not null check (cleanliness_rating between 1 and 5),
  maintenance_rating smallint not null check (maintenance_rating between 1 and 5),
  water_rating smallint not null check (water_rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1500),
  moderation_status public.moderation_status not null default 'APPROVED',
  created_at timestamptz not null default now(),
  unique (washroom_id, user_id)          -- one review per user per washroom
);
create index reviews_w_idx on public.reviews(washroom_id);
create index reviews_u_idx on public.reviews(user_id);

create table public.review_images (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  image_url text not null,
  storage_path text
);

create table public.saved_washrooms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  washroom_id uuid not null references public.washrooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, washroom_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  washroom_id uuid references public.washrooms(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete cascade,
  report_type public.report_type not null,
  description text check (description is null or char_length(description) <= 1500),
  status public.report_status not null default 'OPEN',
  admin_notes text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (washroom_id is not null or review_id is not null)
);
create index reports_status_idx on public.reports(status);

create table public.business_responses (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null unique references public.reviews(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  response text not null check (char_length(response) between 2 and 1000),
  created_at timestamptz not null default now()
);

create table public.user_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);
create index user_activity_u_idx on public.user_activity(user_id, created_at desc);

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
