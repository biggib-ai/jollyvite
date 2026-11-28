#!/usr/bin/env node
import fs from "fs";
import path from "path";

const rootDir = process.cwd();
const strictMode = process.argv.includes("--strict");

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const envLocal = parseEnvFile(path.join(rootDir, ".env.local"));
const envProd = parseEnvFile(path.join(rootDir, ".env.production"));
const env = { ...envLocal, ...envProd, ...process.env };

const blockers = [];
const warnings = [];
const passed = [];

// 1. Custom Domain Check
const siteUrl = (env.NEXT_PUBLIC_SITE_URL || "").trim();
if (
  !siteUrl ||
  siteUrl.includes("localhost") ||
  siteUrl.includes(".vercel.app") ||
  siteUrl.includes(".netlify.app") ||
  !siteUrl.startsWith("https://")
) {
  blockers.push(
    `[DOMAIN] NEXT_PUBLIC_SITE_URL is "${siteUrl || "(unset)"}". Set your live HTTPS custom domain (e.g. https://jollyvite.co.uk) before public launch so WhatsApp OG previews & backup links use your real brand domain.`
  );
} else {
  passed.push(`[DOMAIN] NEXT_PUBLIC_SITE_URL = ${siteUrl}`);
}

// 2. Privacy Email & Data Controller Identity Check
const privacyEmail = (
  env.NEXT_PUBLIC_PRIVACY_EMAIL || "privacy@jollyvite.co.uk"
).trim();
const controllerAddress = (env.NEXT_PUBLIC_CONTROLLER_ADDRESS || "").trim();

warnings.push(
  `[EMAIL] Verify that "${privacyEmail}" forwards to your real inbox (e.g. Cloudflare Email Routing) and NEVER bounces UK GDPR deletion requests.`
);
if (!controllerAddress) {
  blockers.push(
    `[UK GDPR] NEXT_PUBLIC_CONTROLLER_ADDRESS is empty. Before public commercial launch, set your legal Data Controller name (NEXT_PUBLIC_CONTROLLER_NAME) and UK contact/virtual-office address so /privacy complies with UK GDPR Art. 13.`
  );
} else {
  passed.push(`[UK GDPR] Controller address configured (${controllerAddress})`);
}

// 3. Supabase Database & Storage
const sbUrl = (env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const sbKey = (env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
if (!sbUrl.startsWith("https://") || !sbKey) {
  blockers.push(
    `[SUPABASE] NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured in production environment variables.`
  );
} else {
  passed.push(`[SUPABASE] Live Supabase URL & server-only key configured.`);
}

// 4. 30-Day GDPR Retention Cron Secret
const cronSecret = (env.CRON_SECRET || "").trim();
if (!cronSecret || cronSecret.length < 24) {
  blockers.push(
    `[CRON] CRON_SECRET is missing or shorter than 24 characters. Generate one (e.g. openssl rand -hex 32) so 30-day expired party & 24h orphan-image cleanup (/api/cron/cleanup-expired) runs securely.`
  );
} else {
  passed.push(`[CRON] Strong CRON_SECRET configured.`);
}

// 5. Resend Verified Domain Check
const resendKey = (env.RESEND_API_KEY || "").trim();
const resendFrom = (env.RESEND_FROM_EMAIL || "").trim();
if (resendKey) {
  if (!resendFrom || resendFrom.toLowerCase().includes("onboarding@resend.dev")) {
    blockers.push(
      `[RESEND] RESEND_API_KEY is set, but RESEND_FROM_EMAIL uses unverified "${resendFrom || "onboarding@resend.dev"}". Verify SPF/DKIM/DMARC on your domain (e.g. hello@jollyvite.co.uk) or leave RESEND_API_KEY blank until your domain is ready.`
    );
  } else {
    passed.push(`[RESEND] Custom sender configured (${resendFrom}).`);
  }
} else {
  warnings.push(
    `[RESEND] RESEND_API_KEY is blank — optional email backup is disabled (WhatsApp & localStorage backups still work).`
  );
}

// 6. Distributed Rate Limiting (Upstash Redis)
const upstashUrl = (env.UPSTASH_REDIS_REST_URL || "").trim();
const upstashToken = (env.UPSTASH_REDIS_REST_TOKEN || "").trim();
if (!upstashUrl || !upstashToken) {
  warnings.push(
    `[RATE LIMIT] UPSTASH_REDIS_REST_URL / TOKEN not set — using per-instance memory fallback. Connect free Upstash Redis before public traffic so serverless instances share rate limits.`
  );
} else {
  passed.push(`[RATE LIMIT] Upstash Redis distributed rate limiter configured.`);
}

// 7. Commercial Hosting Terms & UK ICO Fee Reminder
const amazonTag = (env.NEXT_PUBLIC_AMAZON_UK_TAG || "").trim();
if (amazonTag) {
  passed.push(`[AFFILIATE] NEXT_PUBLIC_AMAZON_UK_TAG = ${amazonTag}`);
  warnings.push(
    `[HOSTING & ICO] Affiliate monetisation is ACTIVE: (1) Do NOT host on Vercel Hobby (non-commercial only — use Netlify Free, Cloudflare, or Vercel Pro), and (2) confirm UK ICO Tier 1 (£47/yr Direct Debit) Data Protection Fee registration at ico.org.uk.`
  );
} else {
  warnings.push(
    `[AFFILIATE] NEXT_PUBLIC_AMAZON_UK_TAG is blank (gift links open clean Amazon.co.uk searches without commission). When adding your tag later, host on Netlify Free / Cloudflare / Vercel Pro and check UK ICO Tier 1 (£47/yr) registration.`
  );
}

console.log("\n========================================================");
console.log("  JOLLYVITE UK — FINAL PRE-DEPLOYMENT GATE CHECKLIST");
console.log("========================================================\n");

if (passed.length > 0) {
  console.log("PASSED:");
  for (const msg of passed) console.log(`  [OK]   ${msg}`);
  console.log("");
}

if (warnings.length > 0) {
  console.log("REMINDERS BEFORE GOING PUBLIC:");
  for (const msg of warnings) console.log(`  [WARN] ${msg}`);
  console.log("");
}

if (blockers.length > 0) {
  console.log("MUST SET BEFORE FINAL PRODUCTION LAUNCH:");
  for (const msg of blockers) console.log(`  [TODO] ${msg}`);
  console.log("");
}

if (strictMode && blockers.length > 0) {
  process.exit(1);
}
