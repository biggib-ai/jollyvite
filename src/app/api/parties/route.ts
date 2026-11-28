import { NextResponse } from "next/server";
import { sendOrganiserBackupEmail } from "@/lib/email";
import { partyStore } from "@/lib/store";
import { THEME_PACKS } from "@/lib/themes";
import { CreatePartyInput, ThemeId } from "@/lib/types";

function isSafeCustomInviteUrl(url?: string): boolean {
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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreatePartyInput>;

    const childName = body.childName?.trim() ?? "";
    const venueName = body.venueName?.trim() ?? "";
    const postcode = body.postcode?.trim() ?? "";
    const organiserName = body.organiserName?.trim() ?? "";
    const partyDate = body.partyDate?.trim() ?? "";
    const startTime = body.startTime?.trim() ?? "";
    const childAge = Number(body.childAge);

    if (
      !childName ||
      !venueName ||
      !postcode ||
      !organiserName ||
      !partyDate ||
      !startTime ||
      !Number.isFinite(childAge) ||
      childAge < 1 ||
      childAge > 16
    ) {
      return NextResponse.json(
        {
          error:
            "Please fill in your child’s name, age, date, start time, venue, postcode, and organiser name.",
        },
        { status: 400 }
      );
    }

    if (!isSafeCustomInviteUrl(body.customInviteUrl)) {
      return NextResponse.json(
        { error: "Invalid custom invite image URL." },
        { status: 400 }
      );
    }

    const organiserEmail = body.organiserEmail?.trim() ?? "";
    if (
      organiserEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(organiserEmail)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address or leave it blank." },
        { status: 400 }
      );
    }

    const themeId: ThemeId =
      body.themeId && body.themeId in THEME_PACKS
        ? body.themeId
        : "dino-roar";

    const party = await partyStore.createParty({
      childName,
      childAge,
      themeId,
      customInviteUrl: body.customInviteUrl?.trim() || undefined,
      organiserEmail: organiserEmail || undefined,
      partyDate,
      startTime,
      endTime: body.endTime?.trim() ?? "",
      venueName,
      venueAddress: body.venueAddress?.trim() ?? "",
      postcode,
      organiserName,
      hostNote: body.hostNote?.trim() ?? "",
      rsvpDeadline: body.rsvpDeadline?.trim() || undefined,
      interests: Array.isArray(body.interests) ? body.interests : [],
    });

    const backupEmailSent = await sendOrganiserBackupEmail(party);

    return NextResponse.json(
      {
        slug: party.slug,
        adminToken: party.adminToken,
        backupEmailSent,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Something went wrong creating your invite. Please try again." },
      { status: 500 }
    );
  }
}
