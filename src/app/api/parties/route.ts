import { NextResponse } from "next/server";
import { sendOrganiserBackupEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  isSafeCustomInviteUrl,
  isValidIsoDate,
  isValidTime24h,
  MAX_INTEREST_TAGS,
  readJsonBodyWithLimit,
  verifyTurnstileIfConfigured,
} from "@/lib/security";
import { partyStore } from "@/lib/store";
import { THEME_PACKS } from "@/lib/themes";
import { CreatePartyInput, ThemeId } from "@/lib/types";

interface CreatePartyRequestPayload extends Partial<CreatePartyInput> {
  website?: string;
  turnstileToken?: string;
}

export async function POST(request: Request) {
  try {
    const parsedBody =
      await readJsonBodyWithLimit<CreatePartyRequestPayload>(request);
    if (!parsedBody.ok) {
      return NextResponse.json(
        { error: parsedBody.error },
        { status: parsedBody.status }
      );
    }
    const body = parsedBody.data;

    // 1. Honeypot check: silently block automated form-stuffing bots before touching DB/email
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Unable to create invite right now." },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);

    // 2. Optional Cloudflare Turnstile verification (active when TURNSTILE_SECRET_KEY is set)
    const turnstileOk = await verifyTurnstileIfConfigured(
      typeof body.turnstileToken === "string" ? body.turnstileToken : undefined,
      ip
    );
    if (!turnstileOk) {
      return NextResponse.json(
        { error: "Please complete the quick security check and try again." },
        { status: 400 }
      );
    }

    // 3. Rate limit: max 5 party creations per hour per IP
    const partyRl = await checkRateLimit({
      namespace: "create-party",
      identifier: ip,
      limit: 5,
      windowSeconds: 3600,
    });

    if (!partyRl.allowed) {
      return NextResponse.json(
        {
          error:
            "You’ve created several invites recently. Please wait a little while before creating another.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(partyRl.retryAfterSeconds) },
        }
      );
    }

    const organiserEmail =
      typeof body.organiserEmail === "string" ? body.organiserEmail.trim() : "";
    if (
      organiserEmail &&
      (organiserEmail.length > 120 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(organiserEmail))
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address or leave it blank." },
        { status: 400 }
      );
    }

    // Separate tighter rate limit when organiserEmail is supplied (3/day/IP to protect Resend quota)
    if (organiserEmail) {
      const emailRl = await checkRateLimit({
        namespace: "create-party-email",
        identifier: ip,
        limit: 3,
        windowSeconds: 86400,
      });

      if (!emailRl.allowed) {
        return NextResponse.json(
          {
            error:
              "Daily email backup limit reached for this connection. You can leave the email field blank and save your link via WhatsApp instead.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(emailRl.retryAfterSeconds) },
          }
        );
      }
    }

    const childName =
      typeof body.childName === "string" ? body.childName.trim() : "";
    const venueName =
      typeof body.venueName === "string" ? body.venueName.trim() : "";
    const postcode =
      typeof body.postcode === "string" ? body.postcode.trim() : "";
    const organiserName =
      typeof body.organiserName === "string" ? body.organiserName.trim() : "";
    const partyDate =
      typeof body.partyDate === "string" ? body.partyDate.trim() : "";
    const startTime =
      typeof body.startTime === "string" ? body.startTime.trim() : "";
    const endTime =
      typeof body.endTime === "string" ? body.endTime.trim() : "";
    const rsvpDeadline =
      typeof body.rsvpDeadline === "string" ? body.rsvpDeadline.trim() : "";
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

    if (
      !isValidIsoDate(partyDate) ||
      !isValidTime24h(startTime) ||
      (endTime && !isValidTime24h(endTime)) ||
      (rsvpDeadline && !isValidIsoDate(rsvpDeadline))
    ) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid party date and time (e.g. 14:00).",
        },
        { status: 400 }
      );
    }

    // 4. Strict SSRF / Stored-XSS whitelist on customInviteUrl
    if (!isSafeCustomInviteUrl(body.customInviteUrl)) {
      return NextResponse.json(
        {
          error:
            "Custom invite images must be uploaded directly via Jollyvite.",
        },
        { status: 400 }
      );
    }

    const themeId: ThemeId =
      body.themeId && body.themeId in THEME_PACKS
        ? body.themeId
        : "dino-roar";

    const rawInterests = Array.isArray(body.interests)
      ? body.interests
          .filter((item): item is string => typeof item === "string")
          .slice(0, MAX_INTEREST_TAGS)
      : [];

    const party = await partyStore.createParty({
      childName,
      childAge,
      themeId,
      customInviteUrl:
        typeof body.customInviteUrl === "string"
          ? body.customInviteUrl.trim() || undefined
          : undefined,
      organiserEmail: organiserEmail || undefined,
      partyDate,
      startTime,
      endTime,
      venueName,
      venueAddress:
        typeof body.venueAddress === "string" ? body.venueAddress.trim() : "",
      postcode,
      organiserName,
      hostNote: typeof body.hostNote === "string" ? body.hostNote.trim() : "",
      rsvpDeadline: rsvpDeadline || undefined,
      interests: rawInterests,
    });

    const backupEmailSent = await sendOrganiserBackupEmail(party);

    return NextResponse.json(
      {
        slug: party.slug,
        adminToken: party.adminToken,
        updatedAt: party.updatedAt,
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
