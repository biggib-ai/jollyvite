-- Jollyvite Phase 2 Schema & Storage Migration
-- Apply via Supabase CLI: `npx supabase link --project-ref <ref>` && `npm run db:push`

create extension if not exists "pgcrypto";

-- 1. Parties table
create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  admin_token text not null unique,
  child_name text not null,
  child_age smallint not null check (child_age >= 1 and child_age <= 16),
  theme_id text not null default 'dino-roar',
  custom_invite_url text,
  organiser_email text,
  party_date date not null,
  start_time text not null,
  end_time text not null default '',
  venue_name text not null,
  venue_address text not null default '',
  postcode text not null,
  organiser_name text not null,
  host_note text not null default '',
  rsvp_deadline date,
  interests text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_parties_slug on public.parties (slug);
create index if not exists idx_parties_admin_token on public.parties (admin_token);

-- 2. RSVPs table
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  child_name text not null,
  parent_name text not null,
  status text not null check (status in ('going', 'maybe', 'declined')),
  siblings_count smallint not null default 0 check (siblings_count in (0, 1, 2)),
  allergies text[] not null default '{}',
  dietary_note text not null default '',
  message_to_host text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_rsvps_party_id_created on public.rsvps (party_id, created_at desc);

-- 3. Strict Privacy via Row Level Security (RLS)
-- Zero public `anon` policies on `parties` or `rsvps`: all reads/writes go through
-- Next.js Server Components & Route Handlers using `SUPABASE_SERVICE_ROLE_KEY`,
-- making it impossible for any browser client to query `admin_token`, parent names, or allergies.
alter table public.parties enable row level security;
alter table public.rsvps enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.parties to service_role;
grant all privileges on table public.rsvps to service_role;

-- 4. Public Storage Bucket for Custom Invite Images (Canva / JPG / PNG / WebP, max 5MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'party-invites',
  'party-invites',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read access for party invite images" on storage.objects;
create policy "Public read access for party invite images"
  on storage.objects for select
  using (bucket_id = 'party-invites');

-- 5. Seed Live Interactive Demo Party (`leo-turns-6-demo`)
insert into public.parties (
  id,
  slug,
  admin_token,
  child_name,
  child_age,
  theme_id,
  party_date,
  start_time,
  end_time,
  venue_name,
  venue_address,
  postcode,
  organiser_name,
  host_note,
  rsvp_deadline,
  interests
) values (
  '00000000-0000-4000-8000-000000000006',
  'leo-turns-6-demo',
  'demo-host-token-leo-6',
  'Leo',
  6,
  'dino-roar',
  '2026-12-12',
  '14:00',
  '16:00',
  'Bourne Hall Garden Room',
  'Spring Street, Ewell',
  'KT17 1UF',
  'Sarah (Leo’s mum)',
  'Drop-off or stay for a cuppa — totally up to you! Pizza, fruit platters and birthday cake provided. Socks needed for the bouncy castle.',
  '2026-12-05',
  array['LEGO', 'Dinosaurs', 'Pokémon', 'Books & Comics', 'National Geographic Rocks']
)
on conflict (slug) do nothing;

insert into public.rsvps (
  id,
  party_id,
  child_name,
  parent_name,
  status,
  siblings_count,
  allergies,
  dietary_note,
  message_to_host,
  created_at
) values
  (
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000006',
    'Maya',
    'Claire P.',
    'going',
    1,
    array['Nuts / Peanuts'],
    'Severe peanut allergy — we will bring Maya’s EpiPen.',
    'Maya is counting down the sleeps! Little brother Theo (3) coming too if ok.',
    '2026-11-25T11:15:00Z'
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000006',
    'Oliver',
    'Dan M.',
    'going',
    0,
    array[]::text[],
    '',
    'Thanks for the invite! Oliver can’t wait.',
    '2026-11-25T12:05:00Z'
  ),
  (
    '00000000-0000-4000-8000-000000000103',
    '00000000-0000-4000-8000-000000000006',
    'Amara',
    'Priya K.',
    'going',
    0,
    array['Dairy / Milk', 'Vegetarian'],
    'Dairy-free cheese on pizza if possible, otherwise plain base is lovely!',
    'Happy 6th birthday Leo!',
    '2026-11-25T13:20:00Z'
  ),
  (
    '00000000-0000-4000-8000-000000000104',
    '00000000-0000-4000-8000-000000000006',
    'Finley',
    'Hannah W.',
    'maybe',
    0,
    array[]::text[],
    '',
    'Checking football match kick-off time — will confirm by Friday!',
    '2026-11-25T14:40:00Z'
  ),
  (
    '00000000-0000-4000-8000-000000000105',
    '00000000-0000-4000-8000-000000000006',
    'Isla',
    'Tom R.',
    'declined',
    0,
    array[]::text[],
    '',
    'Gutted to miss it — visiting grandparents in Devon that weekend!',
    '2026-11-25T15:10:00Z'
  )
on conflict (id) do nothing;
