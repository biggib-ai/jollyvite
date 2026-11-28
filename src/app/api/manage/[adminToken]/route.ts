import { NextResponse } from "next/server";
import { partyStore } from "@/lib/store";
import { THEME_PACKS } from "@/lib/themes";
import { ThemeId, UpdatePartyInput } from "@/lib/types";

function isSafeCustomInviteUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (/^\/api\/uploads\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;
    const body = (await request.json()) as Partial<UpdatePartyInput>;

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
          { error: "Invalid custom invite image URL." },
          { status: 400 }
        );
      }
      patch.customInviteUrl = body.customInviteUrl;
    }
    if (typeof body.partyDate === "string" && body.partyDate.trim()) {
      patch.partyDate = body.partyDate;
    }
    if (typeof body.startTime === "string" && body.startTime.trim()) {
      patch.startTime = body.startTime;
    }
    if (typeof body.endTime === "string") {
      patch.endTime = body.endTime;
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
      patch.rsvpDeadline = body.rsvpDeadline;
    }
    if (Array.isArray(body.interests)) {
      patch.interests = body.interests;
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
