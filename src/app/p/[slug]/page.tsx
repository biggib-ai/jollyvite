import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarPlus, Download, Info, MapPin, Users } from "lucide-react";
import { GiftIdeasSection } from "@/components/GiftIdeasSection";
import { GuestRsvpSection } from "@/components/GuestRsvpSection";
import { HostRecoveryBanner } from "@/components/HostRecoveryBanner";
import { InviteCardArtwork } from "@/components/InviteCardArtwork";
import { InviteEntranceStage } from "@/components/InviteEntranceStage";
import { SiteFooter } from "@/components/SiteFooter";
import {
  buildGoogleMapsUrl,
  formatTimeRange,
  formatUkDate,
  getBaseUrl,
  getOrdinal,
} from "@/lib/helpers";
import { partyStore } from "@/lib/store";
import { getThemePack } from "@/lib/themes";

interface InvitePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: InvitePageProps): Promise<Metadata> {
  const { slug } = await params;
  const party = await partyStore.getPublicPartyBySlug(slug);

  if (!party) {
    return {
      title: "Party Invite Not Found — Jollyvite",
    };
  }

  const baseUrl = getBaseUrl();
  const title = `You’re Invited: ${party.childName}’s ${getOrdinal(party.childAge)} Birthday Party`;
  const description = `${formatUkDate(party.partyDate)} (${formatTimeRange(party.startTime, party.endTime)}) at ${party.venueName}, ${party.postcode}. Tap to RSVP in 10 seconds & view gift ideas.`;
  const ogImageUrl = `${baseUrl}/api/invite-card/${encodeURIComponent(party.slug)}?format=og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${baseUrl}/p/${party.slug}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${party.childName}'s Birthday Party Invite`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

async function PublicInviteContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const party = await partyStore.getPublicPartyBySlug(slug);

  if (!party) {
    notFound();
  }

  const theme = getThemePack(party.themeId);
  const mapsUrl = buildGoogleMapsUrl(
    party.venueName,
    party.venueAddress,
    party.postcode
  );
  const calendarUrl = `/api/parties/${encodeURIComponent(party.slug)}/calendar`;
  const cardDownloadUrl = `/api/invite-card/${encodeURIComponent(party.slug)}?download=1`;
  const rsvpDeadlineFormatted = party.rsvpDeadline
    ? formatUkDate(party.rsvpDeadline)
    : undefined;

  return (
    <div
      className={`flex-1 flex flex-col bg-gradient-to-b ${theme.pageBackdropClass}`}
    >
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 sm:px-6 pt-5 sm:pt-8 pb-8 space-y-6">
        {/* Auto-Recovery Bar (Visible ONLY if this device created this invite) */}
        <HostRecoveryBanner currentSlug={party.slug} />

        {/* Top Joyful Attendance Pill (Privacy-safe: count only, zero names!) */}
        {party.goingChildrenCount > 0 && (
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-stone-200 px-3.5 py-1 text-xs font-bold text-stone-700 shadow-2xs">
              <Users className="h-3.5 w-3.5 text-emerald-600" />
              {party.goingChildrenCount}{" "}
              {party.goingChildrenCount === 1 ? "child" : "children"} already
              going!
            </span>
          </div>
        )}

        {/* Illustrated Storybook Invite Card with Envelope-Unveil & Confetti */}
        <InviteEntranceStage
          organiserName={party.organiserName}
          accentColor={theme.accentColor}
        >
          <InviteCardArtwork
            childName={party.childName}
            childAge={party.childAge}
            themeId={party.themeId}
            customInviteUrl={party.customInviteUrl}
            partyDate={party.partyDate}
            startTime={party.startTime}
            endTime={party.endTime}
            venueName={party.venueName}
            venueAddress={party.venueAddress}
            postcode={party.postcode}
            organiserName={party.organiserName}
            hostNote={party.hostNote}
          />
        </InviteEntranceStage>

        {/* Thumb-Friendly Quick Actions: Single Compact Row on Mobile & Desktop */}
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-[450px] sm:max-w-none mx-auto w-full">
          <a
            href={calendarUrl}
            className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-2xl bg-white hover:bg-stone-50 border border-stone-200/90 px-2 sm:px-4 py-3 sm:py-3.5 text-[11px] sm:text-sm font-bold text-stone-800 shadow-2xs transition-colors text-center"
          >
            <CalendarPlus className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Add Calendar</span>
          </a>

          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-2xl bg-white hover:bg-stone-50 border border-stone-200/90 px-2 sm:px-4 py-3 sm:py-3.5 text-[11px] sm:text-sm font-bold text-stone-800 shadow-2xs transition-colors text-center"
          >
            <MapPin className="h-4 w-4 text-rose-600 shrink-0" />
            <span>Google Maps</span>
          </a>

          <a
            href={cardDownloadUrl}
            download={`${party.slug}-invite.png`}
            className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-2xl bg-white hover:bg-stone-50 border border-stone-200/90 px-2 sm:px-4 py-3 sm:py-3.5 text-[11px] sm:text-sm font-bold text-stone-800 shadow-2xs transition-colors text-center"
          >
            <Download className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Save Card</span>
          </a>
        </div>

        {/* Full Readable Host Note Box (never truncated so parents don't miss parking/socks info!) */}
        {party.hostNote?.trim() && (
          <div className="rounded-2xl bg-white/90 border border-stone-200/90 px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs flex items-start gap-3">
            <Info
              className="h-4 w-4 sm:h-5 sm:w-5 mt-0.5 shrink-0"
              style={{ color: theme.accentColor }}
            />
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-bold text-stone-900">
                Note from {party.organiserName}
              </p>
              <p className="text-stone-600 leading-relaxed">
                {party.hostNote.trim()}
              </p>
            </div>
          </div>
        )}

        {/* 10-Second RSVP Form */}
        <GuestRsvpSection
          slug={party.slug}
          childHostName={party.childName}
          rsvpDeadlineFormatted={rsvpDeadlineFormatted}
          buttonClass={theme.buttonClass}
        />

        {/* Gift Ideas -> Amazon UK Search with Budget Filters */}
        <GiftIdeasSection
          childName={party.childName}
          childAge={party.childAge}
          interests={party.interests}
        />
      </main>

      <SiteFooter
        showAmazonDisclosure={party.interests.length > 0}
        showViralCta={true}
      />
    </div>
  );
}

export default function PublicInvitePage({ params }: InvitePageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center py-24 text-sm font-semibold text-stone-500">
          Opening party invite…
        </div>
      }
    >
      <PublicInviteContent params={params} />
    </Suspense>
  );
}
