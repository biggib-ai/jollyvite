import React from "react";
import {
  Bike,
  Blocks,
  BookOpen,
  CakeSlice,
  CalendarOff,
  CircleCheck,
  Clock,
  Dices,
  FlaskConical,
  Footprints,
  Gift,
  Heart,
  Palette,
  PartyPopper,
  PawPrint,
  Pickaxe,
  Rainbow,
  Rocket,
  Shield,
  Sparkles,
  TreePine,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getThemePack } from "@/lib/themes";
import { RsvpStatus, ThemeId } from "@/lib/types";

export function JollyviteLogoMark({
  size = "md",
}: {
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-xl"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-9 w-9 rounded-xl";
  const svgDims =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <span
      className={`inline-flex ${dims} items-center justify-center bg-emerald-800 text-white shadow-xs ring-1 ring-emerald-900/10 transition-transform group-hover:scale-105`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={svgDims}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Crisp modern party crown / bunting mark */}
        <path d="M4 18h16" stroke="#FCD34D" strokeWidth="2.2" />
        <path
          d="M4 8l4.2 6L12 6l3.8 8L20 8l-1.6 10H5.6L4 8z"
          fill="rgba(255,255,255,0.16)"
          stroke="currentColor"
        />
        <circle cx="12" cy="3.5" r="1.3" fill="#FCD34D" stroke="none" />
      </svg>
    </span>
  );
}

const THEME_ICON_MAP: Record<ThemeId, LucideIcon> = {
  "dino-roar": Footprints,
  "fairy-woodland": TreePine,
  "space-odyssey": Rocket,
  "football-cup": Trophy,
  "pastel-rainbow": Rainbow,
  "super-splash": PartyPopper,
};

export function ThemeBadgeIcon({
  themeId,
  size = "md",
}: {
  themeId: ThemeId;
  size?: "sm" | "md";
}) {
  const theme = getThemePack(themeId);
  const Icon = THEME_ICON_MAP[themeId] ?? PartyPopper;
  const boxClass = size === "sm" ? "h-7 w-7 rounded-lg" : "h-9 w-9 rounded-xl";
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <span
      className={`inline-flex ${boxClass} items-center justify-center border`}
      style={{
        backgroundColor: theme.outerBg,
        borderColor: theme.innerBorder,
        color:
          theme.id === "space-odyssey" ? "#FFFFFF" : theme.borderAccent,
      }}
      aria-hidden="true"
    >
      <Icon className={iconClass} strokeWidth={2.2} />
    </span>
  );
}

interface InterestVisual {
  icon: LucideIcon;
  tintClass: string;
}

const INTEREST_MAP: Record<string, InterestVisual> = {
  lego: {
    icon: Blocks,
    tintClass: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  "pokémon": {
    icon: Zap,
    tintClass: "bg-yellow-50 text-yellow-800 border-yellow-200/80",
  },
  pokemon: {
    icon: Zap,
    tintClass: "bg-yellow-50 text-yellow-800 border-yellow-200/80",
  },
  bluey: {
    icon: PawPrint,
    tintClass: "bg-sky-50 text-sky-800 border-sky-200/80",
  },
  football: {
    icon: Trophy,
    tintClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  },
  "arts & crafts": {
    icon: Palette,
    tintClass: "bg-rose-50 text-rose-800 border-rose-200/80",
  },
  dinosaurs: {
    icon: Footprints,
    tintClass: "bg-lime-50 text-lime-800 border-lime-200/80",
  },
  unicorns: {
    icon: Sparkles,
    tintClass: "bg-pink-50 text-pink-800 border-pink-200/80",
  },
  "books & comics": {
    icon: BookOpen,
    tintClass: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
  },
  squishmallows: {
    icon: Heart,
    tintClass: "bg-rose-50 text-rose-700 border-rose-200/80",
  },
  "science kits": {
    icon: FlaskConical,
    tintClass: "bg-teal-50 text-teal-800 border-teal-200/80",
  },
  "board games": {
    icon: Dices,
    tintClass: "bg-orange-50 text-orange-800 border-orange-200/80",
  },
  space: {
    icon: Rocket,
    tintClass: "bg-slate-100 text-slate-800 border-slate-200",
  },
  minecraft: {
    icon: Pickaxe,
    tintClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  },
  "paw patrol": {
    icon: Shield,
    tintClass: "bg-blue-50 text-blue-800 border-blue-200/80",
  },
  baking: {
    icon: CakeSlice,
    tintClass: "bg-pink-50 text-pink-800 border-pink-200/80",
  },
  "outdoor play": {
    icon: Bike,
    tintClass: "bg-cyan-50 text-cyan-800 border-cyan-200/80",
  },
};

function resolveInterestVisual(interest: string): InterestVisual {
  const key = interest.trim().toLowerCase();
  return (
    INTEREST_MAP[key] ?? {
      icon: Gift,
      tintClass: "bg-stone-100 text-stone-700 border-stone-200/90",
    }
  );
}

export function InterestIcon({
  interest,
  className = "h-3.5 w-3.5",
}: {
  interest: string;
  className?: string;
}) {
  const { icon: Icon } = resolveInterestVisual(interest);
  return <Icon className={className} strokeWidth={2.1} aria-hidden="true" />;
}

export function InterestTileIcon({ interest }: { interest: string }) {
  const { icon: Icon, tintClass } = resolveInterestVisual(interest);
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${tintClass}`}
      aria-hidden="true"
    >
      <Icon className="h-5 w-5" strokeWidth={2} />
    </span>
  );
}

export function RsvpStatusBadgeIcon({
  status,
  active = false,
}: {
  status: RsvpStatus;
  active?: boolean;
}) {
  if (status === "going") {
    return (
      <span
        className={`mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
          active
            ? "bg-emerald-700 text-white"
            : "bg-emerald-100/80 text-emerald-800"
        }`}
        aria-hidden="true"
      >
        <CircleCheck className="h-5 w-5" strokeWidth={2.2} />
      </span>
    );
  }

  if (status === "maybe") {
    return (
      <span
        className={`mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
          active ? "bg-amber-500 text-white" : "bg-amber-100/80 text-amber-800"
        }`}
        aria-hidden="true"
      >
        <Clock className="h-5 w-5" strokeWidth={2.2} />
      </span>
    );
  }

  return (
    <span
      className={`mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
        active ? "bg-stone-700 text-white" : "bg-stone-200/70 text-stone-600"
      }`}
      aria-hidden="true"
    >
      <CalendarOff className="h-5 w-5" strokeWidth={2.1} />
    </span>
  );
}
