"use client";

import { track } from "@vercel/analytics";

export type JollyviteEventName =
  | "party_created"
  | "rsvp_submitted"
  | "gift_idea_clicked"
  | "viral_cta_clicked";

export function trackJollyviteEvent(
  name: JollyviteEventName,
  properties?: Record<string, string | number | boolean>
): void {
  try {
    track(name, properties);
  } catch {
    // Ignore client blockers gracefully
  }
}
