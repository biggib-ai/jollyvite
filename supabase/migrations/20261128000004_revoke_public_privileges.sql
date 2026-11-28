-- Defense-in-depth: explicitly revoke all privileges on application tables from
-- public / browser-accessible Postgres roles (`anon`, `authenticated`, `public`).
-- All reads & writes go exclusively through server-only `service_role`.

revoke all privileges on table public.parties from anon, authenticated, public;
revoke all privileges on table public.rsvps from anon, authenticated, public;
