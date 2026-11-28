import { NextResponse } from "next/server";
import { DEMO_PARTY_SLUG } from "@/lib/constants";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  isValidSlugFormat,
  MAX_ALLERGY_TAGS,
  readJsonBodyWithLimit,
  verifyTurnstileIfConfigured,
} from "@/lib/security";
import { partyStore } from "@/lib/store";
import { CreateRsvpInput, RsvpStatus, SiblingsCount } from "@/lib/types";

const VALID_STATUSES: RsvpStatus[] = ["going", "maybe", "declined"];

interface RsvpRequestPayload extends Partial<CreateRsvpInput> {
  website?: string;
  turnstileToken?: string;
  allergyConsent?: boolean;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (!isValidSlugFormat(slug)) {
      return NextResponse.json(
        { error: "Party invite not found." },
        { status: 404 }
      );
    }

    const parsedBody =
      await readJsonBodyWithLimit<RsvpRequestPayload>(request);
    if (!parsedBody.ok) {
      return NextResponse.json(
        { error: parsedBody.error },
        { status: parsedBody.status }
      );
    }
    const body = parsedBody.data;

    // 1. Honeypot check: silently fake success so simple spam bots move on without DB writes
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        { ok: true, status: "going" },
        { status: 201 }
      );
    }

    const ip = getClientIp(request);

    // 2. Optional Cloudflare Turnstile check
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

    // 3. Rate limit: 15 RSVPs per 10 minutes per IP
    const rl = await checkRateLimit({
      namespace: "submit-rsvp",
      identifier: ip,
      limit: 15,
      windowSeconds: 600,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many RSVP submissions from your connection. Please wait a couple of minutes and try again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const childName =
      typeof body.childName === "string" ? body.childName.trim() : "";
    const parentName =
      typeof body.parentName === "string" ? body.parentName.trim() : "";
    const status = body.status;

    if (!childName || !parentName || !status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          error:
            "Please enter your child’s name, your name, and whether you can make it.",
        },
        { status: 400 }
      );
    }

    const allergies =
      status === "declined" || !Array.isArray(body.allergies)
        ? []
        : body.allergies
            .filter((item): item is string => typeof item === "string")
            .slice(0, MAX_ALLERGY_TAGS);
    const dietaryNote =
      status === "declined" || typeof body.dietaryNote !== "string"
        ? ""
        : body.dietaryNote.trim();

    // 4. UK GDPR Art. 9 explicit consent check whenever health/allergy data is provided
    const hasHealthOrDietaryData =
      allergies.some((a) => a.trim().length > 0) || dietaryNote.length > 0;

    if (hasHealthOrDietaryData && body.allergyConsent !== true) {
      return NextResponse.json(
        {
          error:
            "Please tick the consent box so we can share your child’s allergy or dietary details privately with the party organiser.",
        },
        { status: 400 }
      );
    }

    // 5. Public Demo Protection: allow interactive demo RSVPs without polluting the live DB
    if (slug === DEMO_PARTY_SLUG) {
      return NextResponse.json(
        { ok: true, status, demo: true },
        { status: 201 }
      );
    }

    const rawSiblings = Number(body.siblingsCount ?? 0);
    const siblingsCount: SiblingsCount =
      rawSiblings === 1 ? 1 : rawSiblings >= 2 ? 2 : 0;

    const saved = await partyStore.submitRsvp(slug, {
      childName,
      parentName,
      status,
      siblingsCount,
      allergies,
      dietaryNote,
      messageToHost:
        typeof body.messageToHost === "string" ? body.messageToHost.trim() : "",
    });

    if (!saved) {
      return NextResponse.json(
        { error: "Party invite not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, status: saved.status }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save your RSVP. Please try again." },
      { status: 500 }
    );
  }
}
