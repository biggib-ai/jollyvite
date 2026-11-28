import { NextResponse } from "next/server";
import { partyStore } from "@/lib/store";
import { CreateRsvpInput, RsvpStatus, SiblingsCount } from "@/lib/types";

const VALID_STATUSES: RsvpStatus[] = ["going", "maybe", "declined"];

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = (await request.json()) as Partial<CreateRsvpInput>;

    const childName = body.childName?.trim() ?? "";
    const parentName = body.parentName?.trim() ?? "";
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

    const rawSiblings = Number(body.siblingsCount ?? 0);
    const siblingsCount: SiblingsCount =
      rawSiblings === 1 ? 1 : rawSiblings >= 2 ? 2 : 0;

    const saved = await partyStore.submitRsvp(slug, {
      childName,
      parentName,
      status,
      siblingsCount,
      allergies: Array.isArray(body.allergies) ? body.allergies : [],
      dietaryNote: body.dietaryNote?.trim() ?? "",
      messageToHost: body.messageToHost?.trim() ?? "",
    });

    if (!saved) {
      return NextResponse.json(
        { error: "Party invite not found." },
        { status: 404 }
      );
    }

    // Strict privacy: never echo sensitive guest lists on public endpoints
    return NextResponse.json({ ok: true, status: saved.status }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save your RSVP. Please try again." },
      { status: 500 }
    );
  }
}
