-- Grant explicit privileges to server-only `service_role` (required when
-- Supabase "Grant API access to new tables automatically" is unchecked).
-- Public `anon` and `authenticated` roles remain completely unprivileged.

grant usage on schema public to service_role;
grant all privileges on table public.parties to service_role;
grant all privileges on table public.rsvps to service_role;
