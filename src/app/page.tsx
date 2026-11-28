import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  HeartHandshake,
  Lock,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { InviteCardArtwork } from "@/components/InviteCardArtwork";
import { JollyviteLogoMark } from "@/components/BrandIcons";
import { HostRecoveryBanner } from "@/components/HostRecoveryBanner";
import { SiteFooter } from "@/components/SiteFooter";
import { DEMO_ADMIN_TOKEN, DEMO_PARTY_SLUG } from "@/lib/store";

export default function LandingPage() {
  return (
    <div className="flex-1 flex flex-col bg-gradient-to-b from-[#FFF8EB] via-[#FFFDF9] to-[#F4F8F2]">
      {/* Top Nav */}
      <header className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <JollyviteLogoMark size="md" />
          <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
            Jollyvite
          </span>
          <span className="hidden sm:inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            Free for UK Parents
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href={`/p/${DEMO_PARTY_SLUG}`}
            className="text-xs sm:text-sm font-semibold text-stone-700 hover:text-stone-950 px-2 sm:px-2.5 py-2 whitespace-nowrap"
          >
            Live Demo
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            Create Invite
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </header>

      <HostRecoveryBanner />

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-6 pb-14 sm:pt-12 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                Made for UK school & nursery WhatsApp groups
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-stone-900 leading-[1.08]">
                Gorgeous kids’ party invites without the{" "}
                <span className="text-emerald-700 underline decoration-amber-300 decoration-4 underline-offset-4">
                  WhatsApp chaos.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Create a storybook invite in 45 seconds. Drop one link into the
                class chat to collect RSVPs, sibling headcounts, food allergies,
                and helpful gift ideas —{" "}
                <strong className="font-semibold text-stone-800">
                  zero sign-ups or apps for parents.
                </strong>
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  href="/create"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-4 text-base font-bold shadow-md hover:shadow-lg transition-all"
                >
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  Create Free Party Invite
                </Link>

                <Link
                  href={`/p/${DEMO_PARTY_SLUG}`}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 px-5 py-4 text-sm sm:text-base font-bold shadow-2xs transition-colors"
                >
                  See Leo’s 6th Party Demo
                  <ArrowRight className="h-4 w-4 text-stone-500" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm text-stone-600 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  100% free • No account needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-600" />
                  Allergies & guest list stay private
                </span>
                <Link
                  href={`/manage/${DEMO_ADMIN_TOKEN}`}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                >
                  Preview Organiser Dashboard →
                </Link>
              </div>
            </div>

            {/* Right Live Illustrated Card Preview */}
            <div className="lg:col-span-5 max-w-md mx-auto w-full">
              <div className="relative">
                <div className="absolute -top-3 -right-2 z-10 inline-flex items-center gap-1 rounded-full bg-amber-400 text-stone-950 px-3.5 py-1 text-xs font-extrabold shadow-md rotate-2">
                  <Sparkles className="h-3.5 w-3.5 text-amber-950" />
                  Ready in 45 secs
                </div>
                <InviteCardArtwork
                  childName="Leo"
                  childAge={6}
                  themeId="dino-roar"
                  partyDate="2026-12-12"
                  startTime="14:00"
                  endTime="16:00"
                  venueName="Bourne Hall Garden Room"
                  venueAddress="Spring Street, Ewell"
                  postcode="KT17 1UF"
                  organiserName="Sarah (Leo’s mum)"
                  hostNote="Pizza, fruit platters & cake provided. Socks needed for the bouncy castle!"
                  compact
                />
              </div>
            </div>
          </div>
        </section>

        {/* Pain -> Solution Value Grid */}
        <section className="bg-white border-y border-stone-200/80 py-14 sm:py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                Everything a party organiser actually needs
              </h2>
              <p className="mt-2 text-sm sm:text-base text-stone-600">
                No more scrolling through 84 unread WhatsApp messages to check
                who’s dairy-free or bringing a little sibling.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl bg-[#FFFDF8] border border-stone-200/90 p-5 space-y-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-stone-900 text-base">
                  WhatsApp-Ready Card
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Download a crisp printable PNG invite card and share a smart
                  link preview straight into your class WhatsApp group.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFDF8] border border-stone-200/90 p-5 space-y-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-800">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-stone-900 text-base">
                  Allergy & Dietary Alerts
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Parents tick nut, dairy, egg or gluten requirements in 10
                  seconds. Only you see the highlighted safety summary.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFDF8] border border-stone-200/90 p-5 space-y-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-stone-900 text-base">
                  Sibling Headcounts
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Know the exact number of children coming (including little
                  brothers and sisters) before ordering party bags.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFFDF8] border border-stone-200/90 p-5 space-y-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                  <Gift className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-stone-900 text-base">
                  “What Are They Into?” Solved
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Pick your child’s favourites (LEGO, Bluey, Football…) so
                  guests can browse Under £10 / £15 / £20 ideas in one tap.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="mx-auto max-w-4xl px-4 sm:px-6 pt-14 pb-4">
          <div className="rounded-3xl bg-emerald-800 text-white px-6 py-10 sm:px-12 sm:py-12 text-center shadow-lg space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-700/80 px-3.5 py-1 text-xs font-semibold text-emerald-100">
              <HeartHandshake className="h-4 w-4 text-amber-300 shrink-0" />
              No passwords or app downloads • Instant WhatsApp link
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold">
              Sorting a birthday party this term?
            </h2>
            <p className="text-emerald-100 text-sm sm:text-base max-w-lg mx-auto">
              Pick one of 6 illustrated themes, add your venue postcode, and
              have your WhatsApp message ready in under a minute.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row justify-center gap-3">
              <Link
                href="/create"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 px-7 py-4 text-base font-extrabold shadow-sm transition-colors"
              >
                Create Free Party Invite
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/p/${DEMO_PARTY_SLUG}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700/70 hover:bg-emerald-700 text-white border border-emerald-500/50 px-6 py-4 text-sm font-bold transition-colors"
              >
                Try Guest RSVP Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter showAmazonDisclosure={true} showViralCta={false} />
    </div>
  );
}
