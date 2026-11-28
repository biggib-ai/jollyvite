import os from "os";
import path from "path";
import type { NextConfig } from "next";

function getLocalNetworkDevOrigins(): string[] {
  const origins = new Set<string>(["127.0.0.1"]);
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const net of entries ?? []) {
      if (net.family === "IPv4" && !net.internal && net.address) {
        origins.add(net.address);
      }
    }
  }
  return Array.from(origins);
}

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  allowedDevOrigins: getLocalNetworkDevOrigins(),
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    const globalHeaders = [
      {
        // Sends zero Referer to any external domain (protecting /manage/[adminToken] capability URLs)
        // while preserving same-origin Referer needed by Next.js dev asset checks on LAN IPs
        key: "Referrer-Policy",
        value: "same-origin",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "X-Frame-Options",
        value: "DENY",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
      },
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/:path*",
        headers: globalHeaders,
      },
      {
        source: "/((?!api/invite-card|api/uploads).*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
