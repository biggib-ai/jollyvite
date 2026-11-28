import React from "react";
import { Sparkles } from "lucide-react";

interface InviteEntranceStageProps {
  children: React.ReactNode;
  organiserName: string;
  accentColor: string;
}

export function InviteEntranceStage({
  children,
  organiserName,
  accentColor,
}: InviteEntranceStageProps) {
  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-stone-200/90 px-3.5 py-1 text-xs font-semibold text-stone-700 shadow-2xs">
          <Sparkles
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: accentColor }}
            strokeWidth={2.2}
          />
          <span>Invitation from {organiserName}</span>
        </span>
      </div>

      <div className="animate-jolly-card">{children}</div>
    </div>
  );
}
