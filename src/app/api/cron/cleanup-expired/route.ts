import crypto from "crypto";
import { NextResponse } from "next/server";
import { DATA_RETENTION_DAYS } from "@/lib/constants";
import { partyStore } from "@/lib/store";

function isAuthorizedCron(authHeader: string | null): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !authHeader) return false;
  const expected = Buffer.from(`Bearer ${secret}`, "utf8");
  const actual = Buffer.from(authHeader, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * UK GDPR Data Minimisation & Storage Limitation (30-Day Post-Party Retention + 24h Orphan Sweep):
 * Invoked daily (`0 3 * * *`) with `Authorization: Bearer <CRON_SECRET>`.
 * 1) Deletes all non-demo parties whose `party_date` is >30 days in the past (cascading RSVPs + Storage files).
 * 2) Sweeps unreferenced custom invite uploads older than 24 hours so abandoned uploads never accumulate.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await partyStore.cleanupExpiredParties(DATA_RETENTION_DAYS);
    return NextResponse.json(
      {
        ok: true,
        retentionDays: DATA_RETENTION_DAYS,
        deletedParties: result.deletedCount,
        deletedOrphanFiles: result.deletedOrphanFiles,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Cleanup failed" },
      { status: 500 }
    );
  }
}
