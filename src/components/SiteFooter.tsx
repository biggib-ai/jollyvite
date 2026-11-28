"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { trackJollyviteEvent } from "@/lib/analytics";

interface SiteFooterProps {
  showAmazonDisclosure?: boolean;
  showViralCta?: boolean;
}

export function SiteFooter({
  showAmazonDisclosure = false,
  showViralCta = true,
}: SiteFooterProps) {
  return (
    <footer className="mt-12 border-t border-stone-200/80 bg-white/70 backdrop-blur-sm">
      <div className="mx-auto max-w-3xl px-4 py-8 text-center space-y-4">
        {showViralCta && (
          <div>
            <Link
              href="/create"
              onClick={() => trackJollyviteEvent("viral_cta_clicked")}
              className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200/90 px-4 py-2 text-xs sm:text-sm font-semibold text-stone-800 hover:bg-amber-100 transition-colors shadow-xs"
            >
              <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
              Made with Jollyvite — Create a free party invite in 45 seconds
            </Link>
          </div>
        )}

        {showAmazonDisclosure && (
          <p className="text-[11px] leading-relaxed text-stone-500 max-w-xl mx-auto">
            Gift Idea Links: As an Amazon Associate, Jollyvite earns from
            qualifying purchases at no extra cost to you. Prices and
            availability are shown live on Amazon.co.uk.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-800 font-medium">
            Jollyvite UK
          </Link>
          <span>•</span>
          <Link href="/create" className="hover:text-stone-800">
            Create Free Invite
          </Link>
          <span>•</span>
          <Link href="/privacy" className="hover:text-stone-800">
            Privacy Notice
          </Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-stone-800">
            Terms of Use
          </Link>
        </div>
      </div>
    </footer>
  );
}
