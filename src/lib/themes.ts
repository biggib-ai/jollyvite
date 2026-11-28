import { ThemeId } from "./types";

export interface ThemePack {
  id: ThemeId;
  name: string;
  tagline: string;
  artworkSrc: string;
  // Web safe-zone padding classes tailored to each illustration's border geometry
  safeZoneClass: string;
  // next/og 1080x1440 pixel safe-zone padding
  ogPadding: {
    top: number;
    bottom: number;
    side: number;
  };
  outerBg: string;
  cardBg: string;
  borderAccent: string;
  innerBorder: string;
  badgeBg: string;
  badgeText: string;
  headingColor: string;
  accentColor: string;
  mutedText: string;
  ruleColor: string;
  pillBg: string;
  pillText: string;
  pageBackdropClass: string;
  buttonClass: string;
}

export const THEME_PACKS: Record<ThemeId, ThemePack> = {
  "dino-roar": {
    id: "dino-roar",
    name: "Dino Safari",
    tagline: "Watercolour jungle foliage & friendly baby dinos",
    artworkSrc: "/themes/dino-roar.jpg",
    safeZoneClass: "pt-[16%] pb-[22%] px-[17%]",
    ogPadding: { top: 230, bottom: 315, side: 190 },
    outerBg: "#DCE8D6",
    cardBg: "#FAF7F0",
    borderAccent: "#35583E",
    innerBorder: "#C5D8BC",
    badgeBg: "#C85A32",
    badgeText: "#FFFDF7",
    headingColor: "#1F3B26",
    accentColor: "#B85630",
    mutedText: "#4A6150",
    ruleColor: "#B8CBB2",
    pillBg: "#EEF5EA",
    pillText: "#2D5336",
    pageBackdropClass: "from-[#EEF4EB] via-[#FFFDF8] to-[#F6EFE4]",
    buttonClass: "bg-[#2F5D3A] hover:bg-[#23472C] text-white",
  },
  "fairy-woodland": {
    id: "fairy-woodland",
    name: "Enchanted Woodland",
    tagline: "Botanical meadow wildflowers & blush toadstools",
    artworkSrc: "/themes/fairy-woodland.jpg",
    safeZoneClass: "pt-[15%] pb-[26%] px-[18%]",
    ogPadding: { top: 215, bottom: 375, side: 200 },
    outerBg: "#F9E2E7",
    cardBg: "#FCF9F5",
    borderAccent: "#9E425B",
    innerBorder: "#ECC7D1",
    badgeBg: "#9E425B",
    badgeText: "#FFFFFF",
    headingColor: "#4A1F2C",
    accentColor: "#A6445E",
    mutedText: "#6E4A55",
    ruleColor: "#E2C2CB",
    pillBg: "#FDF0F3",
    pillText: "#8C334D",
    pageBackdropClass: "from-[#FCF0F3] via-[#FFFDFB] to-[#F3F7EE]",
    buttonClass: "bg-[#9E425B] hover:bg-[#83344A] text-white",
  },
  "space-odyssey": {
    id: "space-odyssey",
    name: "Cosmic Rocket",
    tagline: "Midnight starry sky, retro rocket & golden moon",
    artworkSrc: "/themes/space-odyssey.jpg",
    safeZoneClass: "pt-[16%] pb-[16%] px-[16%]",
    ogPadding: { top: 235, bottom: 235, side: 180 },
    outerBg: "#182246",
    cardBg: "#FDFBF4",
    borderAccent: "#1D2C59",
    innerBorder: "#CBD5F0",
    badgeBg: "#D64E33",
    badgeText: "#FFFFFF",
    headingColor: "#162247",
    accentColor: "#CF4D32",
    mutedText: "#47547A",
    ruleColor: "#CBD4EC",
    pillBg: "#EEF2FF",
    pillText: "#24346B",
    pageBackdropClass: "from-[#EAEFFF] via-[#FAFBFD] to-[#FFF6EE]",
    buttonClass: "bg-[#1B2A59] hover:bg-[#121D40] text-white",
  },
  "football-cup": {
    id: "football-cup",
    name: "Matchday Cup",
    tagline: "Clubhouse bunting, pitch grass & golden trophy",
    artworkSrc: "/themes/football-cup.jpg",
    safeZoneClass: "pt-[16%] pb-[24%] px-[17%]",
    ogPadding: { top: 230, bottom: 345, side: 185 },
    outerBg: "#D2EFE0",
    cardBg: "#FFFFFF",
    borderAccent: "#1B5E3F",
    innerBorder: "#B4E2CA",
    badgeBg: "#1B5E3F",
    badgeText: "#FFFFFF",
    headingColor: "#133A28",
    accentColor: "#B7791F",
    mutedText: "#3E5E4F",
    ruleColor: "#C5DEC9",
    pillBg: "#E9F8F0",
    pillText: "#125E3A",
    pageBackdropClass: "from-[#E8F6EE] via-[#FFFFFF] to-[#FDF8E8]",
    buttonClass: "bg-[#1B5E3F] hover:bg-[#13462F] text-white",
  },
  "pastel-rainbow": {
    id: "pastel-rainbow",
    name: "Sunshine & Confetti",
    tagline: "Hand-painted rainbow arch, clouds & gold stars",
    artworkSrc: "/themes/pastel-rainbow.jpg",
    safeZoneClass: "pt-[31%] pb-[12%] px-[15%]",
    ogPadding: { top: 445, bottom: 175, side: 170 },
    outerBg: "#FFF0D6",
    cardBg: "#FCF9F2",
    borderAccent: "#C86D55",
    innerBorder: "#F2D5C1",
    badgeBg: "#C86D55",
    badgeText: "#FFFFFF",
    headingColor: "#422C29",
    accentColor: "#C2664E",
    mutedText: "#735854",
    ruleColor: "#E8CFC2",
    pillBg: "#FFF3EB",
    pillText: "#B3533B",
    pageBackdropClass: "from-[#FFF6E7] via-[#FFFDFB] to-[#FBF0F3]",
    buttonClass: "bg-[#C86D55] hover:bg-[#B05A43] text-white",
  },
  "super-splash": {
    id: "super-splash",
    name: "Bouncy & Splash",
    tagline: "Watercolour party balloons & golden starbursts",
    artworkSrc: "/themes/super-splash.jpg",
    safeZoneClass: "pt-[16%] pb-[17%] px-[18%]",
    ogPadding: { top: 235, bottom: 245, side: 200 },
    outerBg: "#D6EEFF",
    cardBg: "#FFFFFF",
    borderAccent: "#1E4E8C",
    innerBorder: "#B8E0FC",
    badgeBg: "#1E4E8C",
    badgeText: "#FFFFFF",
    headingColor: "#14345E",
    accentColor: "#D96B43",
    mutedText: "#456387",
    ruleColor: "#C7DDF2",
    pillBg: "#EBF6FF",
    pillText: "#155B8A",
    pageBackdropClass: "from-[#E8F4FF] via-[#FFFFFF] to-[#FFFBEB]",
    buttonClass: "bg-[#1E4E8C] hover:bg-[#163B6B] text-white",
  },
};

export const THEME_LIST: ThemePack[] = Object.values(THEME_PACKS);

export function getThemePack(themeId?: string): ThemePack {
  if (themeId && themeId in THEME_PACKS) {
    return THEME_PACKS[themeId as ThemeId];
  }
  return THEME_PACKS["dino-roar"];
}

export const CURATED_INTERESTS: string[] = [
  "LEGO",
  "Pokémon",
  "Bluey",
  "Football",
  "Arts & Crafts",
  "Dinosaurs",
  "Unicorns",
  "Books & Comics",
  "Squishmallows",
  "Science Kits",
  "Board Games",
  "Space",
  "Minecraft",
  "Paw Patrol",
  "Baking",
  "Outdoor Play",
];

export const COMMON_ALLERGIES: string[] = [
  "Nuts / Peanuts",
  "Dairy / Milk",
  "Egg",
  "Gluten / Coeliac",
  "Soya",
  "Sesame",
  "Vegetarian",
  "Halal",
];
