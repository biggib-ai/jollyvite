import "server-only";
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
 * Fails gracefully (never blocks party creation).
 */
export async function sendOrganiserBackupEmail(party: Party): Promise<boolean> {
  const toEmail = party.organiserEmail?.trim();
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!toEmail || !apiKey) {
    return false;
  }

  const baseUrl = getBaseUrl();
  const manageUrl = `${baseUrl}/manage/${party.adminToken}`;
  const publicUrl = `${baseUrl}/p/${party.slug}`;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Jollyvite <onboarding@resend.dev>";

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
          View RSVPs, sibling headcounts, food allergies, and edit party details:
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
    });

    return res.ok;
  } catch {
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
