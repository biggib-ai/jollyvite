import { NextRequest, NextResponse } from "next/server";
import { buildPartyIcs } from "@/lib/helpers";
import { partyStore } from "@/lib/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const party = await partyStore.getPublicPartyBySlug(slug);

  if (!party) {
    return NextResponse.json({ error: "Party not found" }, { status: 404 });
  }

  const origin = request.nextUrl.origin;
  const inviteUrl = `${origin}/p/${party.slug}`;
  const icsContent = buildPartyIcs(party, inviteUrl);

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${party.slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
