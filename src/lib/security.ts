import "server-only";
import { DEMO_ADMIN_TOKEN } from "./constants";
import { INVITE_STORAGE_BUCKET } from "./supabase";

export const MAX_CUSTOM_INVITE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_JSON_BODY_BYTES = 32 * 1024; // 32 KB max JSON payload
export const MAX_INTEREST_TAGS = 20;
export const MAX_ALLERGY_TAGS = 15;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SLUG_RE = /^[a-z0-9-]{1,80}$/;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const TIME_24H_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const LOCAL_UPLOAD_RE =
  /^\/api\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp))$/i;

const SUPABASE_CUSTOM_PATH_RE =
  /^\/storage\/v1\/object\/public\/party-invites\/(custom\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp))$/i;

export function isValidUuid(value?: string | null): boolean {
  if (!value) return false;
  return UUID_RE.test(value.trim());
}

export function isValidAdminTokenFormat(token?: string | null): boolean {
  if (!token) return false;
  const trimmed = token.trim();
  return trimmed === DEMO_ADMIN_TOKEN || UUID_RE.test(trimmed);
}

export function isValidSlugFormat(slug?: string | null): boolean {
  if (!slug) return false;
  return SLUG_RE.test(slug.trim());
}

export function isValidIsoDate(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  const match = dateStr.trim().match(ISO_DATE_RE);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2024 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isValidTime24h(timeStr?: string | null): boolean {
  if (!timeStr) return false;
  return TIME_24H_RE.test(timeStr.trim());
}

/**
 * Safely parses a JSON request body while enforcing a hard byte cap (`maxBytes`)
 * so oversized payloads cannot exhaust serverless memory.
 */
export async function readJsonBodyWithLimit<T>(
  request: Request,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413; error: string }
> {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload is too large.",
    };
  }

  const bytes = await readResponseWithLimit(
    new Response(request.body),
    maxBytes
  );
  if (!bytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload is too large.",
    };
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    const parsed = JSON.parse(text) as T;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        status: 400,
        error: "Invalid request format.",
      };
    }
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Invalid JSON payload.",
    };
  }
}

function getNormalizedSupabaseOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  const cleaned = raw.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
  try {
    const u = new URL(cleaned);
    if (u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

/**
 * Strict SSRF & Stored-XSS whitelist for `customInviteUrl`.
 * Permits ONLY:
 * 1) Local fallback: `/api/uploads/<uuid>.(jpg|png|webp)`
 * 2) Own Supabase Storage bucket: `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/party-invites/custom/<uuid>.(jpg|png|webp)`
 */
export function isSafeCustomInviteUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;

  if (LOCAL_UPLOAD_RE.test(trimmed)) {
    return true;
  }

  const allowedOrigin = getNormalizedSupabaseOrigin();
  if (!allowedOrigin) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== allowedOrigin) return false;
    if (parsed.search !== "" || parsed.hash !== "") return false;
    return SUPABASE_CUSTOM_PATH_RE.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function extractLocalUploadFilename(url?: string | null): string | null {
  if (!url) return null;
  const match = url.trim().match(LOCAL_UPLOAD_RE);
  return match ? match[1].toLowerCase() : null;
}

export function extractSupabaseStorageObjectPath(
  url?: string | null
): { bucket: string; objectPath: string } | null {
  if (!url) return null;
  const trimmed = url.trim();
  const allowedOrigin = getNormalizedSupabaseOrigin();
  if (!allowedOrigin) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== allowedOrigin) return null;
    if (parsed.search !== "" || parsed.hash !== "") return null;
    const match = parsed.pathname.match(SUPABASE_CUSTOM_PATH_RE);
    if (!match) return null;
    return {
      bucket: INVITE_STORAGE_BUCKET,
      objectPath: match[1],
    };
  } catch {
    return null;
  }
}

/**
 * Inspects actual file magic bytes (never trusts upstream Content-Type or file extension).
 */
export function detectImageMagicBytes(
  bytes: Uint8Array
): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

/**
 * Reads a fetch Response body up to `maxBytes`, aborting immediately if exceeded.
 */
export async function readResponseWithLimit(
  res: Response,
  maxBytes: number
): Promise<Uint8Array | null> {
  const contentLength = Number(res.headers.get("content-length") || "0");
  if (contentLength > maxBytes) {
    return null;
  }
  if (!res.body) return null;

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

/**
 * Verifies Cloudflare Turnstile token when `TURNSTILE_SECRET_KEY` is configured.
 * No-op (`true`) in local dev when `TURNSTILE_SECRET_KEY` is unset.
 */
export async function verifyTurnstileIfConfigured(
  token: string | undefined,
  clientIp: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (!token?.trim()) return false;

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token.trim());
    if (clientIp && clientIp !== "unknown") {
      form.set("remoteip", clientIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
