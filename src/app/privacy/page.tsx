import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { JollyviteLogoMark } from "@/components/BrandIcons";
import { SiteFooter } from "@/components/SiteFooter";
import {
  DATA_CONTROLLER_ADDRESS,
  DATA_CONTROLLER_NAME,
  DATA_RETENTION_DAYS,
  PRIVACY_CONTACT_EMAIL,
} from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Notice — Jollyvite UK",
  description:
    "How Jollyvite protects children’s party details, guest RSVPs, and allergy information under UK GDPR.",
};

export default function PrivacyNoticePage() {
  return (
    <div className="flex-1 flex flex-col bg-[#FFFDF9]">
      <header className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <JollyviteLogoMark size="sm" />
          <span className="font-display text-xl font-bold text-stone-900">
            Jollyvite
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-700 hover:text-stone-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-10">
        <article className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-10 shadow-xs space-y-6 text-sm sm:text-base text-stone-700 leading-relaxed">
          <div className="space-y-2 border-b border-stone-200 pb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              UK GDPR & Data Protection Act 2018
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-900 pt-1">
              Privacy Notice
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Last updated: November 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              1. Who we are & how Jollyvite works
            </h2>
            <p>
              Jollyvite (“we”, “us”, “our”) is a free UK party invite and RSVP
              tool designed for parents and legal guardians aged 18 or over. We
              minimise the personal data we collect, never require user accounts
              or passwords, and never sell or rent personal data to third
              parties.
            </p>
            <p>
              For any privacy questions or data deletion requests, please email{" "}
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
                className="font-bold text-emerald-800 underline"
              >
                {PRIVACY_CONTACT_EMAIL}
              </a>
              . Data Controller: <strong>{DATA_CONTROLLER_NAME}</strong>
              {DATA_CONTROLLER_ADDRESS ? ` (${DATA_CONTROLLER_ADDRESS})` : ""}.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              2. Information we collect
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>From the Party Organiser:</strong> Birthday child’s
                first name and turning age, party date, times, venue name,
                address/postcode, organiser’s name, optional note to parents,
                optional gift interest tags, optional custom uploaded invite
                image, and optional backup email address (used solely to send
                your private organiser link).
              </li>
              <li>
                <strong>From Guest Parents / Carers (RSVPs):</strong> Attending
                child’s first name, parent/carer’s name, attendance status,
                sibling count, optional note to the organiser, and optional food
                allergy or dietary requirements.
              </li>
              <li>
                <strong>Security & Abuse Prevention:</strong> Short-lived IP
                rate-limiting counters to prevent automated spam or abuse.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              3. Private-by-default access & Lawful Basis (UK GDPR)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Guest privacy:</strong> Guest names, parent details, and
                children’s allergy/dietary notes are{" "}
                <strong>never displayed on the public invite link</strong> (
                <code>/p/[slug]</code>). They are visible only via the
                organiser’s unguessable private dashboard link (
                <code>/manage/[token]</code>). All invite and dashboard pages
                include <code>noindex</code> directives so search engines do not
                index party details.
              </li>
              <li>
                <strong>Party coordination (Art. 6(1)(b) & 6(1)(f)):</strong> We
                process party and RSVP details to deliver the invitation and
                headcount service requested by the organiser and responding
                parents.
              </li>
              <li>
                <strong>
                  Children’s allergy & dietary data (Art. 9(2)(a) Explicit
                  Consent):
                </strong>{" "}
                Food allergy and dietary details constitute special category
                health data. We only collect and pass this information to the
                party organiser when the child’s parent or legal guardian ticks
                the explicit consent confirmation on the RSVP form.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              4. Cookies, browser storage & cookieless analytics
            </h2>
            <p>
              Jollyvite does <strong>not</strong> use advertising or cross-site
              tracking cookies. When you create an invite, we save a copy of
              your private organiser link in your own browser’s{" "}
              <code>localStorage</code> so you can easily find your dashboard
              again on that phone without logging in. We also use
              privacy-friendly, cookieless aggregate analytics (Vercel Web
              Analytics) to understand overall page performance without
              identifying individual visitors.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              5. Automatic {DATA_RETENTION_DAYS}-day deletion & instant erasure
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Instant Organiser Deletion:</strong> The party organiser
                can permanently delete their party, all guest RSVPs/allergy
                notes, and any uploaded invite image at any time using the{" "}
                <em>“Delete Party & All Guest Data”</em> button at the bottom of
                their Organiser Dashboard.
              </li>
              <li>
                <strong>Automatic {DATA_RETENTION_DAYS}-Day Expiry:</strong> If
                not deleted sooner, all party records, guest RSVPs, allergy
                notes, and custom uploaded images are automatically and
                permanently purged <strong>{DATA_RETENTION_DAYS} days</strong>{" "}
                after the party date.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              6. Trusted infrastructure providers (Sub-processors)
            </h2>
            <p>
              We use reputable infrastructure providers strictly to host and
              deliver Jollyvite:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Supabase (AWS London, UK — eu-west-2):</strong>{" "}
                Encrypted database and custom invite image storage.
              </li>
              <li>
                <strong>Vercel:</strong> Application hosting and cookieless
                aggregate analytics.
              </li>
              <li>
                <strong>Resend:</strong> Transactional delivery if an organiser
                requests an optional email backup of their manage link.
              </li>
              <li>
                <strong>Upstash / Cloudflare (where enabled):</strong>{" "}
                Rate-limiting and automated bot protection.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              7. Your UK GDPR rights & contacting the ICO
            </h2>
            <p>
              Under UK data protection law, you have the right to request access
              to, rectification of, or erasure of personal data, or to withdraw
              consent for allergy data at any time. Contact the party organiser
              directly (who can delete the party immediately) or email us at{" "}
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
                className="font-bold text-emerald-800 underline"
              >
                {PRIVACY_CONTACT_EMAIL}
              </a>{" "}
              with the invite link so we can remove your entry promptly.
            </p>
            <p>
              You also have the right to lodge a complaint with the UK{" "}
              <strong>Information Commissioner’s Office (ICO)</strong> at{" "}
              <a
                href="https://ico.org.uk"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-800 underline"
              >
                ico.org.uk
              </a>{" "}
              or by calling 0303 123 1113.
            </p>
          </section>
        </article>
      </main>

      <SiteFooter showAmazonDisclosure={false} showViralCta={false} />
    </div>
  );
}
