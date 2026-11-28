import "server-only";
import { DATA_RETENTION_DAYS } from "./constants";
import {
  formatTimeRange,
  formatUkDate,
  getBaseUrl,
  getOrdinal,
} from "./helpers";
import { Party } from "./types";

/**
 * Sends a passwordless backup email containing the organiser's private `/manage/[adminToken]`
 * link via Resend REST API when `RESEND_API_KEY` is configured.
 * Warns clearly in server logs if `onboarding@resend.dev` is used in production.
 */
export async function sendOrganiserBackupEmail(party: Party): Promise<boolean> {
  const toEmail = party.organiserEmail?.trim();
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!toEmail || !apiKey) {
    return false;
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Jollyvite <onboarding@resend.dev>";

  if (fromEmail.toLowerCase().includes("onboarding@resend.dev")) {
    console.warn(
      "[Jollyvite Email Warning] RESEND_FROM_EMAIL is using 'onboarding@resend.dev'. Resend restricts this sandbox address to your own Resend account email only — external organiser emails will fail in production until you verify a custom domain (e.g. hello@jollyvite.co.uk)."
    );
  }

  const baseUrl = getBaseUrl();
  const manageUrl = `${baseUrl}/manage/${party.adminToken}`;
  const publicUrl = `${baseUrl}/p/${party.slug}`;

  const subject = `Your private organiser link — ${party.childName}’s ${getOrdinal(party.childAge)} Birthday Party`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 28px 20px; color: #1c1917;">
      <p style="font-size: 13px; font-weight: 700; color: #047857; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 8px;">
        Jollyvite UK • Organiser Backup
      </p>
      <h1 style="font-size: 24px; font-weight: 800; margin: 0 0 12px; color: #1c1917;">
        ${escapeHtml(party.childName)}’s ${getOrdinal(party.childAge)} Birthday Invite is ready!
      </h1>
      <p style="font-size: 15px; line-height: 1.55; color: #44403c; margin: 0 0 20px;">
        Here is a safe copy of your links for <strong>${escapeHtml(formatUkDate(party.partyDate))} (${escapeHtml(formatTimeRange(party.startTime, party.endTime))})</strong> at <strong>${escapeHtml(party.venueName)}, ${escapeHtml(party.postcode)}</strong>.
      </p>

      <div style="background: #fffbeb; border: 2px solid #fcd34d; border-radius: 16px; padding: 18px; margin-bottom: 18px;">
        <p style="font-size: 13px; font-weight: 700; margin: 0 0 6px; color: #78350f;">
          1. Private Organiser Dashboard (Keep just for you)
        </p>
        <p style="font-size: 13px; color: #57534e; margin: 0 0 12px;">
          View RSVPs, sibling headcounts, food allergies, edit details, or delete party data anytime:
        </p>
        <a href="${manageUrl}" style="display: inline-block; background: #065f46; color: #ffffff; font-weight: 700; font-size: 14px; text-decoration: none; padding: 11px 18px; border-radius: 10px;">
          Open Organiser Dashboard →
        </a>
      </div>

      <div style="background: #f5f5f4; border: 1px solid #e7e5e4; border-radius: 16px; padding: 18px;">
        <p style="font-size: 13px; font-weight: 700; margin: 0 0 6px; color: #1c1917;">
          2. Guest Invite Link (Share in WhatsApp)
        </p>
        <p style="font-size: 13px; margin: 0;">
          <a href="${publicUrl}" style="color: #047857; font-weight: 600;">${publicUrl}</a>
        </p>
      </div>

      <p style="font-size: 12px; color: #78716c; margin-top: 20px;">
        Privacy note: All party and guest RSVP data is automatically deleted ${DATA_RETENTION_DAYS} days after the party date, or immediately if you delete the party from your Organiser Dashboard.
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.warn(
        `[Jollyvite Email Warning] Resend returned HTTP ${res.status} when emailing backup link (${fromEmail.includes("onboarding@resend.dev") ? "likely unverified sandbox sender onboarding@resend.dev" : "check RESEND_API_KEY / domain"}): ${errBody.slice(0, 200)}`
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn("[Jollyvite Email Warning] Failed to reach Resend API:", err);
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
