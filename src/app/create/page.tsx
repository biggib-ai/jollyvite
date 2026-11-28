import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreatePartyForm } from "@/components/CreatePartyForm";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Create a Free Party Invite — Jollyvite UK",
  description:
    "Create an illustrated children’s birthday party invite in 45 seconds and share straight to WhatsApp.",
};

export default function CreatePartyPage() {
  return (
    <div className="flex-1 flex flex-col bg-gradient-to-b from-[#FFF8EB] via-[#FFFDF9] to-[#F4F8F2]">
      <header className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-stone-700 hover:text-stone-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Jollyvite
        </Link>
        <span className="text-xs font-semibold text-stone-500">
          Free • No sign-up required
        </span>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-3 pb-10">
        <div className="mb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-900">
            Create your party invite
          </h1>
          <p className="text-sm sm:text-base text-stone-600 mt-1">
            Fill in the basics below — you can still tweak any detail later from
            your secret organiser link.
          </p>
        </div>

        <CreatePartyForm />
      </main>

      <SiteFooter showAmazonDisclosure={false} showViralCta={false} />
    </div>
  );
}
