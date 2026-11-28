# Task Plan: Jollyvite Lite MVP

## 1. One-Line Pitch
- **Target User:** UK parents organising children's birthday parties (ages 3–11) via school WhatsApp groups or 1-to-1 parent chats.
- **Core Pain:** Tracking RSVPs, sibling headcounts, food allergies, and "what should we get them?" gift questions across chaotic WhatsApp chats is messy and manual.
- **Distribution:** Built-in viral loop (every party invite goes to 10–30 local parents; since a child's birthday is once a year, growth comes from strong first-impression visuals + effortless RSVP converting guest parents into next month's hosts).
- **Monetization (Passive -> Optional Upsells):**
  1. Amazon UK Associates affiliate search links driven by the child's interest tags & budget filters (`Under £10` / `Under £15` / `Under £20`).
  2. Future optional premium upsells (Phase 3, only after Phase 2 real-parent validation).

## 2. MVP Scope

### Phase 1: Core UI & Local Prototype (No DB yet)
- [x] **Landing Page (`/`):** Clear value prop, live interactive demo link, and "Create Free Party Invite" CTA.
- [x] **Create Party Flow (`/create`):** 45-second 1-page form (Child's name, age, curated theme pack, date/time, venue + postcode, host note, curated interest icons + unlimited custom interest tags). Generates `/p/[slug]` + `/manage/[adminToken]`.
- [x] **Output & Sharing Screen:** Downloadable high-craft PNG invite card, 1-click **"Share on WhatsApp"** (`wa.me`) button, 1-click **"Copy WhatsApp Invite Message"**, and **"Save my manage link to WhatsApp"** button.
- [x] **Guest Invite & RSVP Page (`/p/[slug]`):** Mobile-first invite card, Add-to-Calendar (`.ics`) button, Google Maps link, 10-second RSVP form (Child's name, Parent name, Going/Maybe/Can't make it, Siblings count `0 / 1 / 2+`, Allergies/Dietary checkboxes + notes), and **Gift Ideas** section (interest tags -> Amazon UK search links with budget buttons).
- [x] **Host Dashboard (`/manage/[adminToken]`):** Total attending count (including siblings), highlighted **Allergy & Dietary Summary** alert box, guest list table, and 1-click **"Copy D-3 Reminder Message"** button.

### Phase 1.5: First-Impression Design & Real-World WhatsApp UX Polish
- [x] **Modern Vector Icon System:** Replace all OS phone emojis with cohesive `lucide-react` + bespoke SVG brand badges (`BrandIcons.tsx`).
- [x] **Papier / Meri-Meri Grade Watercolour Stationery Themes:** 6 pre-crafted hand-painted watercolour border frames (`public/themes/*.jpg`) with editorial `Fraunces` serif typography on both web cards and `1080×1440` PNG downloads.
- [x] **Polished UK School-Chat Reminders:** Warm, natural British copy with live preview and `D-3 Final Numbers` / `Day-Before Postcode` tabs on `/manage/[adminToken]`.
- [x] **Guest Invite Presentation (`/p/[slug]`):** Clean stationery eyebrow badge + `@container` (`cqw`) proportional typography so cards look identical at `250px`–`450px` mobile/desktop widths without flashy/fragile confetti gimmicks, plus dedicated full-text Organiser Note box.
- [x] **Effortless 3-Step WhatsApp Message & Reminder Builder:** 3 clear scenario cards (`1. Send Invite`, `2. Final Numbers`, `3. Party-Eve Postcode`) + `Class Group` vs `1-to-1 Friend` switch + directly editable message `<textarea>` on `/manage/[adminToken]`.
- [x] **Organiser Link Loss Prevention (No-Login Safety Net):**
  - Auto-recovery banner (`localStorage`) on `/` and `/p/[slug]` so hosts returning on the same phone can reopen `/manage/[adminToken]` in 1 tap even if they closed the tab without saving.
  - Multi-channel self-save buttons on `/create` (`Save to WhatsApp`, `Email Link to Myself`, `Save to Notes / Share`, `Copy Link`).

### Phase 2: Persistence, Custom Upload, Pre-Launch Security/UK GDPR & Live Launch
- [x] Connect Supabase free tier (`parties`, `rsvps` tables + RLS + Storage bucket via SQL migration `supabase/migrations/20261127000001_init_jollyvite.sql`) behind `src/lib/store.ts` (dual-mode with automatic local fallback).
- [x] Custom Invite Image Upload (let hosts upload their own Canva/photo invite image up to 5MB with magic-byte validation via Supabase Storage + local fallback).
- [x] Optional 1-line Organiser Backup Email (Resend free tier REST integration in `src/lib/email.ts`, passwordless) to send the private `/manage/[adminToken]` link to the host's inbox.
- [x] Dynamic OG metadata + `next/og` PNG generation for WhatsApp previews & downloads (`s-maxage=3600` CDN caching + `?v=updatedAt` cache-busting).
- [x] **P0/P1 Pre-Launch Security, UK GDPR, Cost-Bomb & UX Hardening:**
  - Global HTTP security headers (`Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `CSP: frame-ancestors 'none'`, `nosniff`, `Permissions-Policy`, `HSTS`).
  - Strict `customInviteUrl` SSRF/XSS whitelist + 5s/5MB fetch cap + magic-byte re-verification + `sharp` EXIF/GPS home-location stripping on uploaded photos.
  - `?v=` query canonicalization & IP rate limiting on `/api/invite-card/[slug]` to defeat Satori CPU/Storage cache-busting DoS + `.ics` CDN caching.
  - Read-only protection on public demo (`leo-turns-6-demo` / `demo-host-token-leo-6`) + `noindex, nofollow` on `/p/[slug]`.
  - Hardened IP extraction + sliding-window rate limiting (Upstash Redis + memory fallback) across `/api/upload-invite`, `/api/parties`, `/api/parties/[slug]/rsvp`, `/api/manage/[adminToken]`, and `/api/invite-card/[slug]`, plus 32KB JSON body & array caps and explicit Postgres `REVOKE` on `anon, authenticated`.
  - UK GDPR `/privacy` & `/terms`, Art. 9 explicit allergy consent checkbox, 2-step instant party deletion, per-RSVP duplicate/withdrawal removal, and daily Cron (`GET /api/cron/cleanup-expired`) for 30-day expired parties + 24h orphaned uploads.
  - UX/CRO polish: progressive disclosure for optional fields on `/create`, above-the-fold `RSVP in 10 Seconds ↓` jump on `/p/[slug]`, and venue/caterer `Export CSV` (with formula-injection protection) + `Print List` on `/manage/[adminToken]`.
- [ ] Run `npm run preflight` -> configure custom domain (`NEXT_PUBLIC_SITE_URL`), live `privacy@...` email forwarding, Controller UK address, `CRON_SECRET`, and deploy to Netlify Free / Cloudflare / Vercel (see `LAUNCH_GUIDE.md` & `POST_LAUNCH_BACKLOG.md`).

### Validation & Upgrade Gate (Before Phase 3)
- [ ] Observe real UK parent usage & WhatsApp group -> guest-to-host viral conversion from Phase 2.
- [ ] Tune gift-idea click-throughs and add high-demand birthday themes (Unicorns, Superhero, Pirates, Blocks/Gaming, Baking) before deciding on Phase 3.

### Phase 3: Expansion & Premium Upsells (Later)
- [ ] **Theme & Colour Multiplier:** Expand curated watercolour packs + colourway swatches; move large template libraries to CDN object storage (Supabase Storage / Cloudflare R2).
- [ ] **Adjacent Family Events:** Expand the same RSVP/WhatsApp engine to year-round moments (`Playdates`, `End-of-Term Class Parties`, `Halloween`, `Christenings`, `Baby Showers`).
- [ ] **Premium Motion & AI Invites (£1.99–£2.99 one-off upsells):** Greetings Island–style interactive **Animated Envelope** opening experience + custom AI-illustrated child theme cards.
- [ ] **Post-Party Digital Thank You Card Generator** & **Local Directory (`/directory`)** for Surrey / SW London halls & entertainers.

## 3. Out of Scope (Do NOT build in MVP)
- Mandatory user registration/passwords, hall booking/availability calendars, in-app chat, paid WhatsApp Business API integration.
