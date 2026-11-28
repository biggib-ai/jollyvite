export type ThemeId =
  | "dino-roar"
  | "fairy-woodland"
  | "space-odyssey"
  | "football-cup"
  | "pastel-rainbow"
  | "super-splash";

export type RsvpStatus = "going" | "maybe" | "declined";

export type SiblingsCount = 0 | 1 | 2; // 2 represents "2+"

export interface Party {
  id: string;
  slug: string;
  adminToken: string;
  childName: string;
  childAge: number;
  themeId: ThemeId;
  customInviteUrl?: string;
  organiserEmail?: string;
  partyDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  venueName: string;
  venueAddress: string;
  postcode: string;
  organiserName: string;
  hostNote: string;
  rsvpDeadline?: string; // YYYY-MM-DD
  interests: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Strictly privacy-safe public view used on `/p/[slug]`.
 * Never includes `adminToken`, `organiserEmail`, guest names, parent contact info, or allergy/dietary data.
 */
export type PublicParty = Omit<Party, "adminToken" | "organiserEmail"> & {
  goingChildrenCount: number;
};

export interface Rsvp {
  id: string;
  partyId: string;
  childName: string;
  parentName: string;
  status: RsvpStatus;
  siblingsCount: SiblingsCount;
  allergies: string[];
  dietaryNote: string;
  messageToHost: string;
  createdAt: string;
}

export interface HostSummaryStats {
  goingResponses: number;
  goingPartyKids: number;
  goingSiblings: number;
  totalChildrenHeadcount: number;
  maybeResponses: number;
  declinedResponses: number;
  allergyAlerts: Array<{
    rsvpId: string;
    childName: string;
    parentName: string;
    status: RsvpStatus;
    allergies: string[];
    dietaryNote: string;
  }>;
}

export interface AdminPartyView {
  party: Party;
  rsvps: Rsvp[];
  stats: HostSummaryStats;
}

export interface CreatePartyInput {
  childName: string;
  childAge: number;
  themeId: ThemeId;
  customInviteUrl?: string;
  organiserEmail?: string;
  partyDate: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress?: string;
  postcode: string;
  organiserName: string;
  hostNote?: string;
  rsvpDeadline?: string;
  interests: string[];
}

export interface UpdatePartyInput {
  childName?: string;
  childAge?: number;
  themeId?: ThemeId;
  customInviteUrl?: string | null;
  organiserEmail?: string;
  partyDate?: string;
  startTime?: string;
  endTime?: string;
  venueName?: string;
  venueAddress?: string;
  postcode?: string;
  organiserName?: string;
  hostNote?: string;
  rsvpDeadline?: string;
  interests?: string[];
}

export interface CreateRsvpInput {
  childName: string;
  parentName: string;
  status: RsvpStatus;
  siblingsCount: SiblingsCount;
  allergies: string[];
  dietaryNote?: string;
  messageToHost?: string;
}
