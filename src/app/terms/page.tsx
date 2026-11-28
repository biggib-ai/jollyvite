import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { JollyviteLogoMark } from "@/components/BrandIcons";
import { SiteFooter } from "@/components/SiteFooter";
import { PRIVACY_CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Use — Jollyvite UK",
  description:
    "Terms of use, allergy safety notice, and acceptable use rules for Jollyvite UK.",
};

export default function TermsOfUsePage() {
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
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-950">
              <FileText className="h-3.5 w-3.5" />
              Jollyvite UK Terms
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-900 pt-1">
              Terms of Use
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Last updated: November 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              1. For parents & adults aged 18+ only
            </h2>
            <p>
              Jollyvite is designed exclusively for adults aged 18 or over
              (parents, carers, and legal guardians) organising or responding to
              invitations for children’s events. Children must not submit
              personal details to Jollyvite directly.
            </p>
          </section>

          <section className="rounded-2xl bg-rose-50 border border-rose-200 p-4 sm:p-5 space-y-2">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-rose-950">
              2. Important Allergy, Dietary & Food Safety Notice
            </h2>
            <p className="text-rose-950 text-xs sm:text-sm leading-relaxed">
              Jollyvite provides a simple digital checklist to help parents flag
              allergies and dietary needs to a party organiser. However, digital
              forms can be missed, mistyped, or updated late.{" "}
              <strong>
                Ultimate responsibility for verifying food allergies, checking
                ingredient labels, preventing cross-contamination, and ensuring
                children’s safety at any event rests solely with the party
                organiser, venue/caterers, and the attending child’s parent or
                carer.
              </strong>{" "}
              Parents of children with severe or life-threatening allergies
              (such as anaphylaxis) must always speak directly with the party
              organiser before the event and ensure prescribed emergency
              medication (e.g. adrenaline auto-injectors / EpiPens) is present.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              3. Organiser links & acceptable use
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Because Jollyvite operates without passwords, you are
                responsible for keeping your private Organiser Dashboard link (
                <code>/manage/[token]</code>) confidential and sharing only the
                public Guest Invite link (<code>/p/[slug]</code>) in group
                chats.
              </li>
              <li>
                You must not use Jollyvite to send spam, impersonate others,
                scrape data, or submit unlawful, abusive, or misleading content.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              4. Custom uploaded invite images
            </h2>
            <p>
              If you upload your own invitation artwork or photograph, you
              confirm that you own the rights (or have permission from the
              copyright holder, such as Canva or an illustrator) to share it,
              and that you have parental permission before uploading any image
              depicting a recognisable child. We reserve the right to remove any
              unlawful or reported content without notice.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              5. Gift idea links & Amazon UK Associates disclosure
            </h2>
            <p>
              Where an organiser chooses to display optional gift interest tags,
              Jollyvite links those topics to search results on Amazon.co.uk. As
              an Amazon Associate, Jollyvite earns from qualifying purchases at
              no additional cost to you. Jollyvite does not sell, endorse, or
              warrant third-party products on Amazon.co.uk.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              6. Availability & limitation of liability
            </h2>
            <p>
              Jollyvite is provided free of charge on an “as is” and “as
              available” basis. While we take great care to keep the service
              reliable, we do not guarantee uninterrupted availability. Nothing
              in these terms excludes or limits liability where it would be
              unlawful to do so under UK law (including liability for death or
              personal injury caused by negligence, or fraud). Subject to that,
              we are not liable for indirect losses, missed RSVPs, or catering
              arrangements arising from your use of this free tool.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-bold text-stone-900">
              7. Governing law & contact
            </h2>
            <p>
              These Terms of Use are governed by the laws of{" "}
              <strong>England and Wales</strong>, and the courts of England and
              Wales shall have exclusive jurisdiction. Questions? Email{" "}
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
                className="font-bold text-emerald-800 underline"
              >
                {PRIVACY_CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>
      </main>

      <SiteFooter showAmazonDisclosure={false} showViralCta={false} />
    </div>
  );
}
