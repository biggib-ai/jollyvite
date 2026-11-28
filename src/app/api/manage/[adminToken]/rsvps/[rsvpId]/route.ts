import { NextResponse } from "next/server";
import { DEMO_ADMIN_TOKEN } from "@/lib/constants";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isValidAdminTokenFormat } from "@/lib/security";
import { partyStore } from "@/lib/store";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ adminToken: string; rsvpId: string }> }
) {
  try {
    const { adminToken, rsvpId } = await context.params;

    if (!isValidAdminTokenFormat(adminToken) || !rsvpId || rsvpId.length > 64) {
      return NextResponse.json(
        { error: "Guest response not found." },
        { status: 404 }
      );
    }

    if (adminToken === DEMO_ADMIN_TOKEN) {
      return NextResponse.json(
        { error: "The public demo dashboard is read-only." },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      namespace: "manage-rsvp-delete",
      identifier: getClientIp(request),
      limit: 20,
      windowSeconds: 600,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const updatedView = await partyStore.deleteRsvpByAdminToken(
      adminToken,
      rsvpId
    );
    if (!updatedView) {
      return NextResponse.json(
        { error: "Guest response not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedView, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not remove guest response." },
      { status: 500 }
    );
  }
}
