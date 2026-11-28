import { Party, PublicParty } from "./types";

export type BudgetTier = 10 | 15 | 20 | null;

export const BUDGET_OPTIONS: Array<{ label: string; value: BudgetTier }> = [
  { label: "Under £10", value: 10 },
  { label: "Under £15", value: 15 },
  { label: "Under £20", value: 20 },
  { label: "All budgets", value: null },
];

/**
 * Maps an interest tag + child's age + optional budget cap to a clean Amazon UK search URL.
 * Appends `NEXT_PUBLIC_AMAZON_UK_TAG` when configured; never hardcodes ASINs or prices.
 */
export function buildAmazonUkSearchUrl(
  interest: string,
  childAge: number,
  budgetMaxPounds: BudgetTier
): string {
  const cleanInterest = interest.trim();
  const budgetPhrase = budgetMaxPounds ? ` under £${budgetMaxPounds}` : "";
  const searchQuery = `${cleanInterest} gift for ${childAge} year old${budgetPhrase}`;

  const params = new URLSearchParams();
  params.set("k", searchQuery);

  // Amazon UK price filter refinement in pence (p_36: -1000 = Under £10, -1500 = Under £15, -2000 = Under £20)
  if (budgetMaxPounds) {
    params.set("rh", `p_36:-${budgetMaxPounds * 100}`);
  }

  const affiliateTag = process.env.NEXT_PUBLIC_AMAZON_UK_TAG?.trim();
  if (affiliateTag) {
    params.set("tag", affiliateTag);
  }

  return `https://www.amazon.co.uk/s?${params.toString()}`;
}

export function formatUkDate(dateStr: string): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatUkShortDate(dateStr: string): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatUkTime(timeStr: string): string {
  if (!timeStr) return "";
  const [hourStr, minuteStr] = timeStr.split(":");
  const hour = Number(hourStr);
  const minute = Number(minuteStr ?? "0");
  if (Number.isNaN(hour)) return timeStr;
  const period = hour >= 12 ? "pm" : "am";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  if (minute === 0) return `${hour12}${period}`;
  return `${hour12}:${String(minute).padStart(2, "0")}${period}`;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  if (!startTime) return "";
  if (!endTime) return formatUkTime(startTime);
  return `${formatUkTime(startTime)} – ${formatUkTime(endTime)}`;
}

export function getOrdinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export function buildGoogleMapsUrl(
  venueName: string,
  venueAddress: string,
  postcode: string
): string {
  const query = [venueName, venueAddress, postcode]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildWhatsAppDeepLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export type InviteShareTone = "group" | "personal";

export function buildWhatsAppInviteMessage(
  party: Pick<
    Party | PublicParty,
    | "childName"
    | "childAge"
    | "partyDate"
    | "startTime"
    | "endTime"
    | "venueName"
    | "postcode"
    | "organiserName"
  >,
  inviteUrl: string,
  tone: InviteShareTone = "group"
): string {
  const greeting =
    tone === "personal"
      ? `Hiya! We’d so love for your little one to come celebrate *${party.childName}’s ${getOrdinal(party.childAge)} Birthday Party* with us`
      : `Hi everyone! We’d love your little one to join us for *${party.childName}’s ${getOrdinal(party.childAge)} Birthday Party*`;

  return [
    greeting,
    ``,
    `When: ${formatUkDate(party.partyDate)}, ${formatTimeRange(party.startTime, party.endTime)}`,
    `Where: ${party.venueName}, ${party.postcode}`,
    ``,
    `Pop your RSVP (plus any allergies or siblings) on our quick invite page below — takes 10 seconds, no sign-up needed:`,
    `${inviteUrl}`,
    ``,
    `So hope you can make it!`,
    `${party.organiserName} x`,
  ].join("\n");
}

export function buildHostBackupMailtoHref(
  childName: string,
  manageUrl: string,
  publicUrl: string
): string {
  const subject = `My Jollyvite Organiser Link — ${childName}’s Birthday Party`;
  const body = buildHostSelfSaveMessage(childName, manageUrl, publicUrl);
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildHostSelfSaveMessage(
  childName: string,
  manageUrl: string,
  publicUrl: string
): string {
  return [
    `*Jollyvite Organiser Links — ${childName}’s Party*`,
    ``,
    `Private Organiser Dashboard (keep just for you — shows RSVPs & allergies):`,
    `${manageUrl}`,
    ``,
    `Guest Invite Link (for the WhatsApp group):`,
    `${publicUrl}`,
  ].join("\n");
}

export function buildD3ReminderMessage(
  party: Pick<
    Party,
    | "childName"
    | "partyDate"
    | "startTime"
    | "endTime"
    | "venueName"
    | "postcode"
    | "organiserName"
  >,
  inviteUrl: string
): string {
  return [
    `Hi lovely lot! Just a quick note ahead of *${party.childName}’s birthday party* this *${formatUkShortDate(party.partyDate)}* (${formatTimeRange(party.startTime, party.endTime)} at ${party.venueName}, ${party.postcode}).`,
    ``,
    `We’re finalising party bags and catering numbers today — if you haven’t had a chance to pop your RSVP in yet (or need to flag any allergies or siblings), here’s the link handy:`,
    `${inviteUrl}`,
    ``,
    `${party.childName} is counting down the sleeps — can’t wait to celebrate together!`,
    `${party.organiserName} x`,
  ].join("\n");
}

export function buildEveReminderMessage(
  party: Pick<
    Party,
    | "childName"
    | "partyDate"
    | "startTime"
    | "endTime"
    | "venueName"
    | "postcode"
    | "organiserName"
  >,
  inviteUrl: string
): string {
  return [
    `Hi everyone! Very excited for *${party.childName}’s party* (${formatUkShortDate(party.partyDate)}, ${formatTimeRange(party.startTime, party.endTime)}).`,
    ``,
    `Just popping the venue & postcode at the top of the chat so nobody has to scroll:`,
    `${party.venueName}, ${party.postcode}`,
    ``,
    `Full details, map & calendar link if needed: ${inviteUrl}`,
    ``,
    `See you all very soon!`,
    `${party.organiserName} x`,
  ].join("\n");
}

export function buildThankYouMessage(
  party: Pick<Party, "childName" | "childAge" | "organiserName">
): string {
  return [
    `Thank you so much everyone for coming to celebrate *${party.childName}’s ${getOrdinal(party.childAge)} birthday* today!`,
    ``,
    `${party.childName} had the absolute best time and was so spoilt by all your kindness and lovely gifts.`,
    ``,
    `Hope everyone gets home safely and has a relaxing evening!`,
    `${party.organiserName} x`,
  ].join("\n");
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function toIcsLocalDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, "");
  const [hh = "14", mm = "00"] = (timeStr || "14:00").split(":");
  return `${cleanDate}T${hh.padStart(2, "0")}${mm.padStart(2, "0")}00`;
}

export function buildPartyIcs(
  party: Pick<
    Party | PublicParty,
    | "slug"
    | "childName"
    | "childAge"
    | "partyDate"
    | "startTime"
    | "endTime"
    | "venueName"
    | "venueAddress"
    | "postcode"
    | "hostNote"
  >,
  inviteUrl: string
): string {
  const dtStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const dtStart = toIcsLocalDateTime(party.partyDate, party.startTime || "14:00");
  const dtEnd = toIcsLocalDateTime(party.partyDate, party.endTime || "16:00");
  const location = [party.venueName, party.venueAddress, party.postcode]
    .filter(Boolean)
    .join(", ");
  const description = [
    `${party.childName}'s ${getOrdinal(party.childAge)} Birthday Party`,
    party.hostNote ? `Note: ${party.hostNote}` : "",
    `Invite & RSVP: ${inviteUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jollyvite//UK Kids Party Invite//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${party.slug}@jollyvite.co.uk`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/London:${dtStart}`,
    `DTEND;TZID=Europe/London:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`${party.childName}'s ${getOrdinal(party.childAge)} Birthday Party`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  if (process.env.URL) {
    return process.env.URL.replace(/\/$/, "");
  }
  return "http://localhost:3000";
}
