# Project Rules: Jollyvite (UK Kids Party Invite & Gift Ideas)

## 1. Core Strategy
- **Passive-First & Speed over Perfection:** Ship a clean, low-maintenance MVP in 1–2 weeks. Do NOT add user accounts, login flows, payment gateways, or booking engines in MVP.
- **Mobile-First for UK WhatsApp Groups:** 95% of parents will open invite links on mobile directly from WhatsApp. Every screen must feel fast, joyful, and thumb-friendly.
- **Professional Visuals:** Invites must look Canva Pro / Etsy-grade. Use pre-crafted, high-craft illustrated theme packs with crisp typography—never generic boxes or paid per-invite AI generation in the free tier.
- **Copy & Tone:** Write all UI text, placeholders, and code in natural **British English** (e.g., "postcode", "organiser", "favourites", "colour", "£"). Avoid generic AI marketing buzzwords.

## 2. Tech Stack & Architecture
- **Framework:** Next.js (App Router, TypeScript) + Tailwind CSS + Lucide React icons.
- **Hosting:** Vercel (free tier).
- **Database & Storage Abstraction:** Start Phase 1 with clean local mock/JSON storage behind a `src/lib/store.ts` interface so UI & flows can be tested immediately; swap in Supabase (free tier, CLI migrations only—never manual table edits) in Phase 2 without rewriting UI.
- **No-Auth Magic Link Pattern & Privacy:**
  - Public invite URL: `/p/[slug]` (anyone with the link can view party details, submit RSVP, and browse gift ideas).
  - Secret host dashboard URL: `/manage/[adminToken]` (use unguessable `crypto.randomUUID()` tokens; host edits details, views guest/allergy summary, and copies reminder messages).
  - **Strict Privacy:** Never expose guest parent contact details or children's allergy/dietary data on `/p/[slug]`—only on `/manage/[adminToken]`.
- **Invite Images & WhatsApp Preview (OG Meta):**
  - Generate crisp, downloadable PNG invite cards and `og:image` previews via `next/og` (`ImageResponse`) by compositing clean typography onto pre-crafted illustrated theme assets.
  - Every `/p/[slug]` route must generate clean Open Graph metadata (`og:title`, `og:description`, `og:image`) for WhatsApp link previews.
- **Frictionless WhatsApp Sharing:** Use free `wa.me/?text=...` deep links and 1-click copy buttons for invite messages, host magic-link self-save, and D-3 reminders (never paid WhatsApp Business API).
- **Interest Tags & Amazon UK Affiliate:**
  - Host selects from curated icon tags (e.g., Lego, Pokémon, Football, Bluey) or types unlimited custom tags.
  - Map tags + child's age + budget filters (`Under £10`, `Under £15`, `Under £20`) to **Amazon UK search URLs** (`https://www.amazon.co.uk/s?k=...&tag=...`) with `NEXT_PUBLIC_AMAZON_UK_TAG` appended cleanly.
  - Never hardcode specific product prices or brittle ASINs; always display the required Amazon Associates disclosure in the footer.

## 3. Session Memory Protocol
- **Session Start:** Always read `task_plan.md` and the latest entry in `progress.md` first before proposing changes. When discussing post-launch iterations, traffic milestones, or hosting changes, also check `POST_LAUNCH_BACKLOG.md` and remind the user of matching Optional items.
- **Session End ("마무리" / "wrap up") & Milestones:** Maintain **one entry per day (`## YYYY-MM-DD`)** in `progress.md` (merge into today's entry if it already exists). Start each daily entry with a **1–3 line plain-language summary** for non-technical readers, followed by **detailed technical notes** (completed work, decisions/bugs fixed, exact next step), and update checkboxes in `task_plan.md`.
- **Final Pre-Deploy Gate (MANDATORY Reminder Before Live Launch):** Right before final production deployment, ALWAYS run `npm run preflight` and explicitly stop/remind the user to confirm: (1) Live custom HTTPS domain (`NEXT_PUBLIC_SITE_URL`), (2) Working inbound email forwarding for `NEXT_PUBLIC_PRIVACY_EMAIL` + UK GDPR Art. 13 Controller name/UK address, (3) Verified Resend DNS (`SPF`/`DKIM`/`DMARC`) if email backup is enabled, (4) Strong `CRON_SECRET` + Upstash Redis keys, and (5) Commercial hosting terms (Netlify Free / Cloudflare / Vercel Pro) + UK ICO Tier 1 fee check when `NEXT_PUBLIC_AMAZON_UK_TAG` is enabled.
