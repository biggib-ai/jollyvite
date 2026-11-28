import React from "react";
import Image from "next/image";
import {
  formatTimeRange,
  formatUkDate,
  getOrdinal,
} from "@/lib/helpers";
import { getThemePack } from "@/lib/themes";
import { ThemeId } from "@/lib/types";

export interface InviteCardProps {
  childName: string;
  childAge: number;
  themeId: ThemeId;
  customInviteUrl?: string;
  partyDate: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress?: string;
  postcode: string;
  organiserName: string;
  hostNote?: string;
  compact?: boolean;
}

function StationeryFlourish({ color }: { color: string }) {
  return (
    <div
      className="flex items-center justify-center gap-[2.2cqw] my-[2.6cqw]"
      aria-hidden="true"
    >
      <span
        className="h-px w-[9cqw] opacity-75"
        style={{ backgroundColor: color }}
      />
      <svg
        viewBox="0 0 12 12"
        className="h-[2.2cqw] w-[2.2cqw] opacity-80"
        fill={color}
      >
        <path d="M6 0L7.6 4.4L12 6L7.6 7.6L6 12L4.4 7.6L0 6L4.4 4.4Z" />
      </svg>
      <span
        className="h-px w-[9cqw] opacity-75"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export function InviteCardArtwork({
  childName,
  childAge,
  themeId,
  customInviteUrl,
  partyDate,
  startTime,
  endTime,
  venueName,
  venueAddress,
  postcode,
  organiserName,
}: InviteCardProps) {
  const theme = getThemePack(themeId);
  const displayName = childName.trim() || "Leo";
  const displayAge = Number(childAge) || 6;

  // Custom Canva / Uploaded Invite Card Mode (preserves exact uploaded aspect ratio & design)
  if (customInviteUrl?.trim()) {
    return (
      <div className="mx-auto w-full max-w-[450px]">
        <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_18px_45px_-12px_rgba(28,25,23,0.18)] ring-1 ring-stone-900/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customInviteUrl.trim()}
            alt={`${displayName}’s ${getOrdinal(displayAge)} Birthday Invite`}
            className="w-full h-auto block"
          />
        </div>
      </div>
    );
  }

  const dateLabel = partyDate
    ? formatUkDate(partyDate)
    : "Saturday, 12 December 2026";
  const timeLabel = startTime
    ? formatTimeRange(startTime, endTime)
    : "2pm – 4pm";
  const displayVenue = venueName.trim() || "Bourne Hall Garden Room";
  const displayPostcode = postcode.trim().toUpperCase() || "KT17 1UF";
  const displayOrganiser = organiserName.trim() || "Sarah (Leo’s mum)";

  return (
    <div className="mx-auto w-full max-w-[450px]">
      <div
        className="@container relative aspect-[3/4] w-full overflow-hidden rounded-[1.75rem] shadow-[0_18px_45px_-12px_rgba(28,25,23,0.18)] ring-1 ring-stone-900/10 select-none"
        style={{ backgroundColor: theme.cardBg }}
      >
        {/* Hand-painted watercolour stationery frame */}
        <Image
          src={theme.artworkSrc}
          alt={`${theme.name} illustrated stationery border`}
          fill
          priority
          sizes="(max-width: 640px) 92vw, 450px"
          className="object-cover object-center pointer-events-none"
        />

        {/* Subtle tactile paper edge sheen */}
        <div
          className="pointer-events-none absolute inset-2.5 rounded-[1.3rem] border border-white/40"
          aria-hidden="true"
        />

        {/* Proportional Container-Query Stationery Typography (scales identically at 250px–450px) */}
        <div
          className={`relative z-10 flex h-full w-full flex-col items-center justify-between text-center ${theme.safeZoneClass}`}
        >
          {/* Top Eyebrow */}
          <p
            className="text-[2.35cqw] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.borderAccent }}
          >
            Join Us to Celebrate
          </p>

          {/* Centrepiece Name & Turning Age */}
          <div className="my-auto flex flex-col items-center max-w-[92%]">
            <h1
              className="font-display text-[9.6cqw] font-extrabold tracking-tight leading-[1.03]"
              style={{ color: theme.headingColor }}
            >
              {displayName}
            </h1>
            <p
              className="font-display italic text-[4.3cqw] font-semibold mt-[0.8cqw]"
              style={{ color: theme.accentColor }}
            >
              {getOrdinal(displayAge)} Birthday Party
            </p>

            <StationeryFlourish color={theme.ruleColor} />

            {/* Date & Time */}
            <p
              className="text-[3.25cqw] font-extrabold tracking-wide leading-snug"
              style={{ color: theme.headingColor }}
            >
              {dateLabel}
            </p>
            <p
              className="text-[3.05cqw] font-bold mt-[0.5cqw]"
              style={{ color: theme.accentColor }}
            >
              {timeLabel}
            </p>

            <div
              className="my-[2.4cqw] h-px w-[9cqw] opacity-70"
              style={{ backgroundColor: theme.ruleColor }}
            />

            {/* Venue & Postcode */}
            <p
              className="text-[3.3cqw] font-bold leading-snug"
              style={{ color: theme.headingColor }}
            >
              {displayVenue}
            </p>
            <p
              className="text-[2.65cqw] mt-[0.5cqw] leading-snug"
              style={{ color: theme.mutedText }}
            >
              {[venueAddress?.trim(), displayPostcode]
                .filter(Boolean)
                .join(" • ")}
            </p>
          </div>

          {/* Bottom Stationery Signature (narrowed horizontally to clear corner illustrations) */}
          <p
            className="max-w-[74%] text-[2.2cqw] font-bold uppercase tracking-[0.14em] leading-snug"
            style={{ color: theme.borderAccent }}
          >
            Hosted by {displayOrganiser}
          </p>
        </div>
      </div>
    </div>
  );
}
