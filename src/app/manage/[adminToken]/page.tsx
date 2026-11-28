import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HostDashboardClient } from "@/components/HostDashboardClient";
import { JollyviteLogoMark } from "@/components/BrandIcons";
import { SiteFooter } from "@/components/SiteFooter";
import { partyStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Organiser Dashboard — Jollyvite UK",
  robots: {
    index: false,
    follow: false,
  },
};

interface ManagePageProps {
  params: Promise<{ adminToken: string }>;
}

async function ManageDashboardContent({
  params,
}: {
  params: Promise<{ adminToken: string }>;
}) {
  const { adminToken } = await params;
  const adminView = await partyStore.getPartyByAdminToken(adminToken);

  if (!adminView) {
    notFound();
  }

  return (
    <HostDashboardClient initialData={adminView} adminToken={adminToken} />
  );
}

export default function ManagePartyPage({ params }: ManagePageProps) {
  return (
    <div className="flex-1 flex flex-col bg-gradient-to-b from-[#FFF8EB] via-[#FFFDF9] to-[#F4F8F2]">
      <header className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <JollyviteLogoMark size="sm" />
          <span className="font-display text-xl font-bold text-stone-900">
            Jollyvite
          </span>
        </Link>

        <Link
          href="/create"
          className="text-xs sm:text-sm font-bold text-emerald-800 hover:underline"
        >
          + Create Another Invite
        </Link>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-3 pb-10">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm font-semibold text-stone-500">
              Loading organiser dashboard…
            </div>
          }
        >
          <ManageDashboardContent params={params} />
        </Suspense>
      </main>

      <SiteFooter showAmazonDisclosure={false} showViralCta={false} />
    </div>
  );
}
