"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, KeyRound } from "lucide-react";

interface StoredHostParty {
  childName: string;
  slug: string;
  adminToken: string;
  createdAt: string;
}

const STORAGE_KEY = "jollyvite_host_parties";

function subscribeStorage(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): null {
  return null;
}

function parseSavedParties(raw: string | null): StoredHostParty[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredHostParty =>
        typeof item?.slug === "string" &&
        typeof item?.adminToken === "string" &&
        typeof item?.childName === "string"
    );
  } catch {
    return [];
  }
}

interface HostRecoveryBannerProps {
  /**
   * When provided on `/p/[slug]`, only displays if this browser created this exact invite.
   * When omitted on `/`, displays the user's most recently created invite on this device.
   */
  currentSlug?: string;
}

export function HostRecoveryBanner({ currentSlug }: HostRecoveryBannerProps) {
  const raw = useSyncExternalStore(
    subscribeStorage,
    getSnapshot,
    getServerSnapshot
  );
  const saved = parseSavedParties(raw);

  if (saved.length === 0) return null;

  if (currentSlug) {
    const match = saved.find((item) => item.slug === currentSlug);
    if (!match) return null;

    return (
      <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-2 font-semibold text-stone-800">
          <KeyRound className="h-4 w-4 text-amber-800 shrink-0" />
          You created {match.childName}’s invite on this device
        </span>
        <Link
          href={`/manage/${encodeURIComponent(match.adminToken)}`}
          className="inline-flex items-center gap-1 font-extrabold text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
        >
          Open Organiser Dashboard
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  const latest = saved[0];
  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-2">
      <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-2 font-semibold text-stone-800">
          <KeyRound className="h-4 w-4 text-amber-800 shrink-0" />
          <span>
            Welcome back! Organising{" "}
            <strong>{latest.childName}’s Birthday Party</strong>?
          </span>
        </span>
        <div className="flex items-center gap-3">
          <Link
            href={`/p/${encodeURIComponent(latest.slug)}`}
            className="font-semibold text-stone-600 hover:text-stone-900"
          >
            Guest Link
          </Link>
          <Link
            href={`/manage/${encodeURIComponent(latest.adminToken)}`}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 text-xs font-bold transition-colors"
          >
            Manage RSVPs
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
