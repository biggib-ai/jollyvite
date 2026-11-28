-- Index to support fast 30-day post-party UK GDPR retention cleanup (`party_date < current_date - 30`)
create index if not exists idx_parties_party_date on public.parties (party_date);
