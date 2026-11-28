import { NextResponse } from "next/server";
import { DEMO_ADMIN_TOKEN } from "@/lib/constants";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  isSafeCustomInviteUrl,
  isValidAdminTokenFormat,
  isValidIsoDate,
  isValidTime24h,
  MAX_INTEREST_TAGS,
  readJsonBodyWithLimit,
} from "@/lib/security";
import { partyStore } from "@/lib/store";
import { THEME_PACKS } from "@/lib/themes";
import { ThemeId, UpdatePartyInput } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;

    if (!isValidAdminTokenFormat(adminToken)) {
      return NextResponse.json(
        { error: "Invalid organiser link." },
        { status: 404 }
      );
    }

    if (adminToken === DEMO_ADMIN_TOKEN) {
      return NextResponse.json(
        {
          error:
            "This public demo dashboard is read-only. Create a free invite to test editing!",
        },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      namespace: "manage-party-write",
      identifier: getClientIp(request),
      limit: 20,
      windowSeconds: 600,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many update attempts. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const parsedBody =
      await readJsonBodyWithLimit<Partial<UpdatePartyInput>>(request);
    if (!parsedBody.ok) {
      return NextResponse.json(
        { error: parsedBody.error },
        { status: parsedBody.status }
      );
    }
    const body = parsedBody.data;
    const patch: UpdatePartyInput = {};

    if (typeof body.childName === "string" && body.childName.trim()) {
      patch.childName = body.childName;
    }
    if (body.childAge !== undefined) {
      const age = Number(body.childAge);
      if (Number.isFinite(age) && age >= 1 && age <= 16) {
        patch.childAge = age;
      }
    }
    if (body.themeId && body.themeId in THEME_PACKS) {
      patch.themeId = body.themeId as ThemeId;
    }
    if (body.customInviteUrl !== undefined) {
      if (!isSafeCustomInviteUrl(body.customInviteUrl)) {
        return NextResponse.json(
          {
            error:
              "Custom invite images must be uploaded directly via Jollyvite.",
          },
          { status: 400 }
        );
      }
      patch.customInviteUrl = body.customInviteUrl;
    }
    if (typeof body.partyDate === "string" && body.partyDate.trim()) {
      if (!isValidIsoDate(body.partyDate)) {
        return NextResponse.json(
          { error: "Please choose a valid party date." },
          { status: 400 }
        );
      }
      patch.partyDate = body.partyDate.trim();
    }
    if (typeof body.startTime === "string" && body.startTime.trim()) {
      if (!isValidTime24h(body.startTime)) {
        return NextResponse.json(
          { error: "Please enter a valid start time." },
          { status: 400 }
        );
      }
      patch.startTime = body.startTime.trim();
    }
    if (typeof body.endTime === "string") {
      const trimmedEnd = body.endTime.trim();
      if (trimmedEnd && !isValidTime24h(trimmedEnd)) {
        return NextResponse.json(
          { error: "Please enter a valid finish time." },
          { status: 400 }
        );
      }
      patch.endTime = trimmedEnd;
    }
    if (typeof body.venueName === "string" && body.venueName.trim()) {
      patch.venueName = body.venueName;
    }
    if (typeof body.venueAddress === "string") {
      patch.venueAddress = body.venueAddress;
    }
    if (typeof body.postcode === "string" && body.postcode.trim()) {
      patch.postcode = body.postcode;
    }
    if (typeof body.organiserName === "string" && body.organiserName.trim()) {
      patch.organiserName = body.organiserName;
    }
    if (typeof body.hostNote === "string") {
      patch.hostNote = body.hostNote;
    }
    if (typeof body.rsvpDeadline === "string") {
      const trimmedDeadline = body.rsvpDeadline.trim();
      if (trimmedDeadline && !isValidIsoDate(trimmedDeadline)) {
        return NextResponse.json(
          { error: "Please choose a valid RSVP deadline date." },
          { status: 400 }
        );
      }
      patch.rsvpDeadline = trimmedDeadline;
    }
    if (Array.isArray(body.interests)) {
      patch.interests = body.interests
        .filter((item): item is string => typeof item === "string")
        .slice(0, MAX_INTEREST_TAGS);
    }

    const updated = await partyStore.updatePartyByAdminToken(adminToken, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Invalid organiser link." },
        { status: 404 }
      );
    }

    return NextResponse.json(updated, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not update party details." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;

    if (!isValidAdminTokenFormat(adminToken)) {
      return NextResponse.json(
        { error: "Party not found or already deleted." },
        { status: 404 }
      );
    }

    if (adminToken === DEMO_ADMIN_TOKEN) {
      return NextResponse.json(
        {
          error: "The public demo party cannot be deleted.",
        },
        { status: 403 }
      );
    }

    const rl = await checkRateLimit({
      namespace: "manage-party-delete",
      identifier: getClientIp(request),
      limit: 10,
      windowSeconds: 600,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const deleted = await partyStore.deletePartyByAdminToken(adminToken);
    if (!deleted) {
      return NextResponse.json(
        { error: "Party not found or already deleted." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Could not delete party right now. Please try again." },
      { status: 500 }
    );
  }
}
