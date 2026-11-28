"use client";

import React, { useState } from "react";
import { ExternalLink, Gift } from "lucide-react";
import { InterestTileIcon } from "@/components/BrandIcons";
import { trackJollyviteEvent } from "@/lib/analytics";
import {
  BUDGET_OPTIONS,
  BudgetTier,
  buildAmazonUkSearchUrl,
} from "@/lib/helpers";

interface GiftIdeasSectionProps {
  childName: string;
  childAge: number;
  interests: string[];
}

export function GiftIdeasSection({
  childName,
  childAge,
  interests,
}: GiftIdeasSectionProps) {
  const [selectedBudget, setSelectedBudget] = useState<BudgetTier>(15);

  if (!interests || interests.length === 0) {
    return null;
  }

  return (
    <section
      id="gifts"
      className="rounded-3xl bg-white border border-stone-200/90 p-5 sm:p-8 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-stone-900">
              {childName}’s Favourites & Gift Ideas
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
              Zero obligation — just handy inspiration if you’re wondering what{" "}
              {childName} (age {childAge}) is currently into!
            </p>
          </div>
        </div>
      </div>

      {/* Budget Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500 mr-1">
          Budget:
        </span>
        {BUDGET_OPTIONS.map((opt) => {
          const active = selectedBudget === opt.value;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => setSelectedBudget(opt.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                active
                  ? "bg-amber-400 text-stone-950 border-amber-400 shadow-2xs"
                  : "bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Interest Cards -> Amazon UK Search */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {interests.map((interest) => {
          const href = buildAmazonUkSearchUrl(
            interest,
            childAge,
            selectedBudget
          );
          return (
            <a
              key={interest}
              href={href}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() =>
                trackJollyviteEvent("gift_idea_clicked", {
                  interest,
                  budget: selectedBudget ?? "all",
                })
              }
              className="group flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-[#FFFDF9] hover:border-amber-400 hover:bg-amber-50/40 p-3.5 sm:p-4 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <InterestTileIcon interest={interest} />
                <div className="min-w-0">
                  <p className="font-bold text-stone-900 text-sm sm:text-base leading-snug">
                    {interest}
                  </p>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {selectedBudget
                      ? `Age ${childAge} • Under £${selectedBudget}`
                      : `Age ${childAge} • Amazon.co.uk`}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-xl bg-stone-100 group-hover:bg-amber-300/80 px-2.5 py-1.5 text-xs font-bold text-stone-800 shrink-0 transition-colors">
                Browse
                <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </a>
          );
        })}
      </div>

      {/* Adjacent Amazon Associates Disclosure (ASA / CAP & Amazon UK Operating Agreement compliant) */}
      <p className="text-[11px] text-stone-500 leading-relaxed border-t border-stone-100 pt-3">
        Affiliate disclosure: As an Amazon Associate, Jollyvite earns from
        qualifying purchases on Amazon.co.uk at no extra cost to you.
      </p>
    </section>
  );
}
