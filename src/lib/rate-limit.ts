import "server-only";
import crypto from "crypto";

export interface RateLimitOptions {
  namespace: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

declare global {
  var __jollyviteSlidingWindows: Map<string, number[]> | undefined;
}

function getMemoryStore(): Map<string, number[]> {
  if (!globalThis.__jollyviteSlidingWindows) {
    globalThis.__jollyviteSlidingWindows = new Map<string, number[]>();
  }
  return globalThis.__jollyviteSlidingWindows;
}

export function getClientIp(request: Request): string {
  // Prefer single-source edge headers overwritten directly by Vercel / Cloudflare / Netlify
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);

  const netlifyIp = request.headers.get("x-nf-client-connection-ip")?.trim();
  if (netlifyIp) return netlifyIp.slice(0, 64);

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  // Fallback to rightmost X-Forwarded-For hop so client-prepended spoofed IPs cannot bypass limits
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 64);
  }

  return "127.0.0.1";
}

function checkMemorySlidingWindow({
  namespace,
  identifier,
  limit,
  windowSeconds,
}: RateLimitOptions): RateLimitResult {
  const store = getMemoryStore();
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const cutoff = now - windowMs;
  const key = `${namespace}:${identifier}`;

  // Occasional garbage collection so map never grows unbounded
  if (store.size > 2000) {
    for (const [k, timestamps] of store.entries()) {
      const valid = timestamps.filter((t) => t > now - 86_400_000);
      if (valid.length === 0) {
        store.delete(k);
      } else {
        store.set(k, valid);
      }
    }
  }

  const recent = (store.get(key) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    store.set(key, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(key, recent);
  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Distributed sliding-window rate limiter via Upstash Redis REST API when
 * `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` are configured,
 * with automatic fallback to safe in-memory sliding-window limiting.
 */
export async function checkRateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(
    /\/$/,
    ""
  );
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!upstashUrl || !upstashToken) {
    return checkMemorySlidingWindow(options);
  }

  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  const cutoff = now - windowMs;
  const redisKey = `jollyvite:rl:${options.namespace}:${options.identifier}`;
  const member = `${now}:${crypto.randomBytes(4).toString("hex")}`;

  try {
    const res = await fetch(`${upstashUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", redisKey, 0, cutoff],
        ["ZCARD", redisKey],
        ["ZADD", redisKey, now, member],
        ["PEXPIRE", redisKey, windowMs],
      ]),
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      return checkMemorySlidingWindow(options);
    }

    const results = (await res.json()) as Array<{ result?: number }>;
    const countBefore = Number(results?.[1]?.result ?? 0);

    if (countBefore >= options.limit) {
      // Remove the speculatively added member so rejected attempts don't extend lockout forever
      await fetch(`${upstashUrl}/zrem/${encodeURIComponent(redisKey)}/${encodeURIComponent(member)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${upstashToken}` },
        signal: AbortSignal.timeout(2000),
      }).catch(() => {});

      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.min(options.windowSeconds, 60),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, options.limit - (countBefore + 1)),
      retryAfterSeconds: 0,
    };
  } catch {
    return checkMemorySlidingWindow(options);
  }
}
