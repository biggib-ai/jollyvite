import { NextRequest, NextResponse } from "next/server";
import { buildPartyIcs } from "@/lib/helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isValidSlugFormat } from "@/lib/security";
import { partyStore } from "@/lib/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!isValidSlugFormat(slug)) {
    return NextResponse.json({ error: "Party not found" }, { status: 404 });
  }

  const rl = await checkRateLimit({
    namespace: "calendar-ics",
    identifier: getClientIp(request),
    limit: 30,
    windowSeconds: 600,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many calendar downloads. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  const party = await partyStore.getPublicPartyBySlug(slug);

  if (!party) {
    return NextResponse.json(
      { error: "Party not found" },
      {
        status: 404,
        headers: { "Cache-Control": "public, s-maxage=60" },
      }
    );
  }

  const origin = request.nextUrl.origin;
  const inviteUrl = `${origin}/p/${party.slug}`;
  const icsContent = buildPartyIcs(party, inviteUrl);

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${party.slug}.ics"`,
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
