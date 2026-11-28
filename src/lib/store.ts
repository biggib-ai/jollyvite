import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import {
  DATA_RETENTION_DAYS,
  DEMO_ADMIN_TOKEN,
  DEMO_PARTY_SLUG,
} from "./constants";
import {
  extractLocalUploadFilename,
  extractSupabaseStorageObjectPath,
  isValidAdminTokenFormat,
  isValidSlugFormat,
  isValidUuid,
  MAX_ALLERGY_TAGS,
  MAX_INTEREST_TAGS,
} from "./security";
import { getSupabaseServerClient, INVITE_STORAGE_BUCKET } from "./supabase";
import {
  AdminPartyView,
  CreatePartyInput,
  CreateRsvpInput,
  HostSummaryStats,
  Party,
  PublicParty,
  Rsvp,
  RsvpStatus,
  SiblingsCount,
  ThemeId,
  UpdatePartyInput,
} from "./types";

export { DEMO_ADMIN_TOKEN, DEMO_PARTY_SLUG };

export interface PartyStore {
  getPublicPartyBySlug(slug: string): Promise<PublicParty | null>;
  getPartyByAdminToken(adminToken: string): Promise<AdminPartyView | null>;
  createParty(input: CreatePartyInput): Promise<Party>;
  updatePartyByAdminToken(
    adminToken: string,
    patch: UpdatePartyInput
  ): Promise<AdminPartyView | null>;
  deletePartyByAdminToken(adminToken: string): Promise<boolean>;
  deleteRsvpByAdminToken(
    adminToken: string,
    rsvpId: string
  ): Promise<AdminPartyView | null>;
  cleanupExpiredParties(
    retentionDays?: number
  ): Promise<{ deletedCount: number; deletedOrphanFiles: number }>;
  submitRsvp(slug: string, input: CreateRsvpInput): Promise<Rsvp | null>;
}

interface LocalDbSchema {
  parties: Party[];
  rsvps: Rsvp[];
}

interface PartyRow {
  id: string;
  slug: string;
  admin_token: string;
  child_name: string;
  child_age: number;
  theme_id: string;
  custom_invite_url: string | null;
  organiser_email: string | null;
  party_date: string;
  start_time: string;
  end_time: string;
  venue_name: string;
  venue_address: string;
  postcode: string;
  organiser_name: string;
  host_note: string;
  rsvp_deadline: string | null;
  interests: string[] | null;
  created_at: string;
  updated_at: string;
}

interface RsvpRow {
  id: string;
  party_id: string;
  child_name: string;
  parent_name: string;
  status: RsvpStatus;
  siblings_count: number;
  allergies: string[] | null;
  dietary_note: string;
  message_to_host: string;
  created_at: string;
}

function createInitialSeedData(): LocalDbSchema {
  const demoPartyId = "party-demo-leo-6";
  return {
    parties: [
      {
        id: demoPartyId,
        slug: DEMO_PARTY_SLUG,
        adminToken: DEMO_ADMIN_TOKEN,
        childName: "Leo",
        childAge: 6,
        themeId: "dino-roar",
        partyDate: "2026-12-12",
        startTime: "14:00",
        endTime: "16:00",
        venueName: "Bourne Hall Garden Room",
        venueAddress: "Spring Street, Ewell",
        postcode: "KT17 1UF",
        organiserName: "Sarah (Leo’s mum)",
        hostNote:
          "Drop-off or stay for a cuppa — totally up to you! Pizza, fruit platters and birthday cake provided. Socks needed for the bouncy castle.",
        rsvpDeadline: "2026-12-05",
        interests: [
          "LEGO",
          "Dinosaurs",
          "Pokémon",
          "Books & Comics",
          "National Geographic Rocks",
        ],
        createdAt: "2026-11-25T10:00:00.000Z",
        updatedAt: "2026-11-25T10:00:00.000Z",
      },
    ],
    rsvps: [
      {
        id: "rsvp-demo-1",
        partyId: demoPartyId,
        childName: "Maya",
        parentName: "Claire P.",
        status: "going",
        siblingsCount: 1,
        allergies: ["Nuts / Peanuts"],
        dietaryNote: "Severe peanut allergy — we will bring Maya’s EpiPen.",
        messageToHost:
          "Maya is counting down the sleeps! Little brother Theo (3) coming too if ok.",
        createdAt: "2026-11-25T11:15:00.000Z",
      },
      {
        id: "rsvp-demo-2",
        partyId: demoPartyId,
        childName: "Oliver",
        parentName: "Dan M.",
        status: "going",
        siblingsCount: 0,
        allergies: [],
        dietaryNote: "",
        messageToHost: "Thanks for the invite! Oliver can’t wait.",
        createdAt: "2026-11-25T12:05:00.000Z",
      },
      {
        id: "rsvp-demo-3",
        partyId: demoPartyId,
        childName: "Amara",
        parentName: "Priya K.",
        status: "going",
        siblingsCount: 0,
        allergies: ["Dairy / Milk", "Vegetarian"],
        dietaryNote:
          "Dairy-free cheese on pizza if possible, otherwise plain base is lovely!",
        messageToHost: "Happy 6th birthday Leo!",
        createdAt: "2026-11-25T13:20:00.000Z",
      },
      {
        id: "rsvp-demo-4",
        partyId: demoPartyId,
        childName: "Finley",
        parentName: "Hannah W.",
        status: "maybe",
        siblingsCount: 0,
        allergies: [],
        dietaryNote: "",
        messageToHost:
          "Checking football match kick-off time — will confirm by Friday!",
        createdAt: "2026-11-25T14:40:00.000Z",
      },
      {
        id: "rsvp-demo-5",
        partyId: demoPartyId,
        childName: "Isla",
        parentName: "Tom R.",
        status: "declined",
        siblingsCount: 0,
        allergies: [],
        dietaryNote: "",
        messageToHost:
          "Gutted to miss it — visiting grandparents in Devon that weekend!",
        createdAt: "2026-11-25T15:10:00.000Z",
      },
    ],
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "jollyvite-db.json");

declare global {
  var __jollyviteMemoryStore: LocalDbSchema | undefined;
}

async function readDb(): Promise<LocalDbSchema> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalDbSchema;
    if (Array.isArray(parsed.parties) && Array.isArray(parsed.rsvps)) {
      return parsed;
    }
  } catch {
    // Initialize file store or fallback to memory store
  }

  if (globalThis.__jollyviteMemoryStore) {
    return globalThis.__jollyviteMemoryStore;
  }

  const seeded = createInitialSeedData();
  await writeDb(seeded);
  return seeded;
}

async function writeDb(data: LocalDbSchema): Promise<void> {
  globalThis.__jollyviteMemoryStore = data;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback
  }
}

async function removeCustomInviteAssets(
  urls: Array<string | null | undefined>
): Promise<void> {
  const supabasePaths: string[] = [];
  const localFilenames: string[] = [];

  for (const url of urls) {
    if (!url) continue;
    const sbTarget = extractSupabaseStorageObjectPath(url);
    if (sbTarget) {
      supabasePaths.push(sbTarget.objectPath);
      continue;
    }
    const localName = extractLocalUploadFilename(url);
    if (localName) {
      localFilenames.push(localName);
    }
  }

  if (supabasePaths.length > 0) {
    const supabase = getSupabaseServerClient();
    if (supabase) {
      await supabase.storage
        .from(INVITE_STORAGE_BUCKET)
        .remove(supabasePaths)
        .catch(() => {});
    }
  }

  for (const fname of localFilenames) {
    const fullPath = path.join(DATA_DIR, "uploads", fname);
    await fs.unlink(fullPath).catch(() => {});
  }
}

function getCutoffDateIso(retentionDays: number): string {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - retentionDays);
  return cutoff.toISOString().split("T")[0];
}

function slugifyParty(childName: string, childAge: number): string {
  const cleanName = childName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const shortSuffix = crypto.randomBytes(2).toString("hex");
  return `${cleanName || "party"}-turns-${childAge}-${shortSuffix}`;
}

function computeStats(rsvps: Rsvp[]): HostSummaryStats {
  const goingList = rsvps.filter((r) => r.status === "going");
  const maybeList = rsvps.filter((r) => r.status === "maybe");
  const declinedList = rsvps.filter((r) => r.status === "declined");

  const goingPartyKids = goingList.length;
  const goingSiblings = goingList.reduce(
    (acc, r) => acc + (r.siblingsCount || 0),
    0
  );

  const allergyAlerts = rsvps
    .filter(
      (r) =>
        r.status !== "declined" &&
        (r.allergies.length > 0 || r.dietaryNote.trim().length > 0)
    )
    .map((r) => ({
      rsvpId: r.id,
      childName: r.childName,
      parentName: r.parentName,
      status: r.status,
      allergies: r.allergies,
      dietaryNote: r.dietaryNote,
    }));

  return {
    goingResponses: goingList.length,
    goingPartyKids,
    goingSiblings,
    totalChildrenHeadcount: goingPartyKids + goingSiblings,
    maybeResponses: maybeList.length,
    declinedResponses: declinedList.length,
    allergyAlerts,
  };
}

function toPublicParty(party: Party, goingChildrenCount: number): PublicParty {
  // Explicitly strip adminToken & organiserEmail; never include guest names, parent details, or allergies.
  const {
    adminToken: _omitToken,
    organiserEmail: _omitEmail,
    ...safeFields
  } = party;
  void _omitToken;
  void _omitEmail;

  return {
    ...safeFields,
    goingChildrenCount,
  };
}

function mapRowToParty(row: PartyRow): Party {
  return {
    id: row.id,
    slug: row.slug,
    adminToken: row.admin_token,
    childName: row.child_name,
    childAge: row.child_age,
    themeId: row.theme_id as ThemeId,
    customInviteUrl: row.custom_invite_url || undefined,
    organiserEmail: row.organiser_email || undefined,
    partyDate: row.party_date,
    startTime: row.start_time,
    endTime: row.end_time || "",
    venueName: row.venue_name,
    venueAddress: row.venue_address || "",
    postcode: row.postcode,
    organiserName: row.organiser_name,
    hostNote: row.host_note || "",
    rsvpDeadline: row.rsvp_deadline || undefined,
    interests: Array.isArray(row.interests) ? row.interests : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRowToRsvp(row: RsvpRow): Rsvp {
  const sib = Number(row.siblings_count);
  const siblingsCount: SiblingsCount = sib === 1 ? 1 : sib >= 2 ? 2 : 0;
  return {
    id: row.id,
    partyId: row.party_id,
    childName: row.child_name,
    parentName: row.parent_name,
    status: row.status,
    siblingsCount,
    allergies: Array.isArray(row.allergies) ? row.allergies : [],
    dietaryNote: row.dietary_note || "",
    messageToHost: row.message_to_host || "",
    createdAt: row.created_at,
  };
}

const ORPHAN_UPLOAD_GRACE_MS = 24 * 60 * 60 * 1000; // 24 hours

function sanitizeInterests(interests: string[]): string[] {
  return Array.from(
    new Set(interests.map((tag) => tag.trim().slice(0, 40)).filter(Boolean))
  ).slice(0, MAX_INTEREST_TAGS);
}

function sanitizeAllergies(allergies: string[]): string[] {
  return Array.from(
    new Set(allergies.map((item) => item.trim().slice(0, 40)).filter(Boolean))
  ).slice(0, MAX_ALLERGY_TAGS);
}

class SupabasePartyStore implements PartyStore {
  async getPublicPartyBySlug(slug: string): Promise<PublicParty | null> {
    if (!isValidSlugFormat(slug)) return null;
    const supabase = getSupabaseServerClient();
    if (!supabase) return null;

    const { data: row, error } = await supabase
      .from("parties")
      .select("*")
      .eq("slug", slug)
      .maybeSingle<PartyRow>();

    if (error || !row) return null;

    const { data: goingRows } = await supabase
      .from("rsvps")
      .select("siblings_count")
      .eq("party_id", row.id)
      .eq("status", "going");

    const goingChildrenCount = (goingRows ?? []).reduce(
      (sum, r) => sum + 1 + (Number(r.siblings_count) || 0),
      0
    );

    return toPublicParty(mapRowToParty(row), goingChildrenCount);
  }

  async getPartyByAdminToken(
    adminToken: string
  ): Promise<AdminPartyView | null> {
    if (!isValidAdminTokenFormat(adminToken)) return null;
    const supabase = getSupabaseServerClient();
    if (!supabase) return null;

    const { data: row, error } = await supabase
      .from("parties")
      .select("*")
      .eq("admin_token", adminToken)
      .maybeSingle<PartyRow>();

    if (error || !row) return null;

    const { data: rsvpRows } = await supabase
      .from("rsvps")
      .select("*")
      .eq("party_id", row.id)
      .order("created_at", { ascending: false })
      .returns<RsvpRow[]>();

    const rsvps = (rsvpRows ?? []).map(mapRowToRsvp);
    return {
      party: mapRowToParty(row),
      rsvps,
      stats: computeStats(rsvps),
    };
  }

  async createParty(input: CreatePartyInput): Promise<Party> {
    const supabase = getSupabaseServerClient();
    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    const childAge = Math.min(16, Math.max(1, Number(input.childAge) || 6));
    let slug = slugifyParty(input.childName, childAge);

    for (let attempt = 0; attempt < 4; attempt++) {
      const { data: existing } = await supabase
        .from("parties")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (!existing) break;
      slug = slugifyParty(input.childName, childAge);
    }

    const insertPayload = {
      slug,
      admin_token: crypto.randomUUID(),
      child_name: input.childName.trim().slice(0, 50),
      child_age: childAge,
      theme_id: input.themeId,
      custom_invite_url: input.customInviteUrl?.trim() || null,
      organiser_email: input.organiserEmail?.trim().slice(0, 120) || null,
      party_date: input.partyDate,
      start_time: input.startTime,
      end_time: input.endTime || "",
      venue_name: input.venueName.trim().slice(0, 100),
      venue_address: (input.venueAddress ?? "").trim().slice(0, 140),
      postcode: input.postcode.trim().toUpperCase().slice(0, 12),
      organiser_name: input.organiserName.trim().slice(0, 60),
      host_note: (input.hostNote ?? "").trim().slice(0, 500),
      rsvp_deadline: input.rsvpDeadline || null,
      interests: sanitizeInterests(input.interests),
    };

    const { data: created, error } = await supabase
      .from("parties")
      .insert(insertPayload)
      .select("*")
      .single<PartyRow>();

    if (error || !created) {
      throw new Error(error?.message || "Failed to create party in Supabase.");
    }

    return mapRowToParty(created);
  }

  async updatePartyByAdminToken(
    adminToken: string,
    patch: UpdatePartyInput
  ): Promise<AdminPartyView | null> {
    if (!isValidAdminTokenFormat(adminToken) || adminToken === DEMO_ADMIN_TOKEN) {
      return null;
    }
    const supabase = getSupabaseServerClient();
    if (!supabase) return null;

    const { data: existingRow } = await supabase
      .from("parties")
      .select("id,custom_invite_url")
      .eq("admin_token", adminToken)
      .maybeSingle<{ id: string; custom_invite_url: string | null }>();

    if (!existingRow) return null;

    const updateFields: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (patch.childName !== undefined) {
      updateFields.child_name = patch.childName.trim().slice(0, 50);
    }
    if (patch.childAge !== undefined) {
      updateFields.child_age = Math.min(
        16,
        Math.max(1, Number(patch.childAge) || 6)
      );
    }
    if (patch.themeId !== undefined) updateFields.theme_id = patch.themeId;
    if (patch.customInviteUrl !== undefined) {
      updateFields.custom_invite_url = patch.customInviteUrl?.trim() || null;
    }
    if (patch.organiserEmail !== undefined) {
      updateFields.organiser_email =
        patch.organiserEmail.trim().slice(0, 120) || null;
    }
    if (patch.partyDate !== undefined) updateFields.party_date = patch.partyDate;
    if (patch.startTime !== undefined) updateFields.start_time = patch.startTime;
    if (patch.endTime !== undefined) updateFields.end_time = patch.endTime;
    if (patch.venueName !== undefined) {
      updateFields.venue_name = patch.venueName.trim().slice(0, 100);
    }
    if (patch.venueAddress !== undefined) {
      updateFields.venue_address = patch.venueAddress.trim().slice(0, 140);
    }
    if (patch.postcode !== undefined) {
      updateFields.postcode = patch.postcode.trim().toUpperCase().slice(0, 12);
    }
    if (patch.organiserName !== undefined) {
      updateFields.organiser_name = patch.organiserName.trim().slice(0, 60);
    }
    if (patch.hostNote !== undefined) {
      updateFields.host_note = patch.hostNote.trim().slice(0, 500);
    }
    if (patch.rsvpDeadline !== undefined) {
      updateFields.rsvp_deadline = patch.rsvpDeadline || null;
    }
    if (patch.interests !== undefined) {
      updateFields.interests = sanitizeInterests(patch.interests);
    }

    const { data: updated, error } = await supabase
      .from("parties")
      .update(updateFields)
      .eq("admin_token", adminToken)
      .select("*")
      .maybeSingle<PartyRow>();

    if (error || !updated) return null;

    // Clean up replaced custom invite image if changed
    if (
      patch.customInviteUrl !== undefined &&
      existingRow.custom_invite_url &&
      existingRow.custom_invite_url !== updated.custom_invite_url
    ) {
      await removeCustomInviteAssets([existingRow.custom_invite_url]);
    }

    const { data: rsvpRows } = await supabase
      .from("rsvps")
      .select("*")
      .eq("party_id", updated.id)
      .order("created_at", { ascending: false })
      .returns<RsvpRow[]>();

    const rsvps = (rsvpRows ?? []).map(mapRowToRsvp);
    return {
      party: mapRowToParty(updated),
      rsvps,
      stats: computeStats(rsvps),
    };
  }

  async deletePartyByAdminToken(adminToken: string): Promise<boolean> {
    if (!isValidAdminTokenFormat(adminToken) || adminToken === DEMO_ADMIN_TOKEN) {
      return false;
    }
    const supabase = getSupabaseServerClient();
    if (!supabase) return false;

    const { data: existing } = await supabase
      .from("parties")
      .select("id,custom_invite_url")
      .eq("admin_token", adminToken)
      .maybeSingle<{ id: string; custom_invite_url: string | null }>();

    if (!existing) return false;

    const { error } = await supabase
      .from("parties")
      .delete()
      .eq("id", existing.id);

    if (error) return false;

    await removeCustomInviteAssets([existing.custom_invite_url]);
    return true;
  }

  async deleteRsvpByAdminToken(
    adminToken: string,
    rsvpId: string
  ): Promise<AdminPartyView | null> {
    if (
      !isValidAdminTokenFormat(adminToken) ||
      adminToken === DEMO_ADMIN_TOKEN ||
      !isValidUuid(rsvpId)
    ) {
      return null;
    }
    const supabase = getSupabaseServerClient();
    if (!supabase) return null;

    const { data: partyRow } = await supabase
      .from("parties")
      .select("id")
      .eq("admin_token", adminToken)
      .maybeSingle<{ id: string }>();

    if (!partyRow) return null;

    const { error } = await supabase
      .from("rsvps")
      .delete()
      .eq("id", rsvpId)
      .eq("party_id", partyRow.id);

    if (error) return null;

    return this.getPartyByAdminToken(adminToken);
  }

  async cleanupExpiredParties(
    retentionDays = DATA_RETENTION_DAYS
  ): Promise<{ deletedCount: number; deletedOrphanFiles: number }> {
    const supabase = getSupabaseServerClient();
    if (!supabase) return { deletedCount: 0, deletedOrphanFiles: 0 };

    let deletedCount = 0;
    const cutoffDate = getCutoffDateIso(retentionDays);
    const { data: expiredRows, error } = await supabase
      .from("parties")
      .select("id,slug,custom_invite_url")
      .neq("slug", DEMO_PARTY_SLUG)
      .lt("party_date", cutoffDate)
      .limit(500)
      .returns<
        Array<{ id: string; slug: string; custom_invite_url: string | null }>
      >();

    if (!error && expiredRows && expiredRows.length > 0) {
      const ids = expiredRows.map((r) => r.id);
      const { error: deleteErr } = await supabase
        .from("parties")
        .delete()
        .in("id", ids);

      if (!deleteErr) {
        await removeCustomInviteAssets(
          expiredRows.map((r) => r.custom_invite_url)
        );
        deletedCount = expiredRows.length;
      }
    }

    // Sweep abandoned/unlinked custom uploads in `party-invites/custom/` older than 24h
    let deletedOrphanFiles = 0;
    try {
      const { data: activeUrlRows } = await supabase
        .from("parties")
        .select("custom_invite_url")
        .not("custom_invite_url", "is", null)
        .returns<Array<{ custom_invite_url: string | null }>>();

      const referencedPaths = new Set<string>();
      for (const row of activeUrlRows ?? []) {
        const parsed = extractSupabaseStorageObjectPath(row.custom_invite_url);
        if (parsed) {
          referencedPaths.add(parsed.objectPath.toLowerCase());
        }
      }

      const { data: listed } = await supabase.storage
        .from(INVITE_STORAGE_BUCKET)
        .list("custom", { limit: 1000 });

      const orphanCutoffMs = Date.now() - ORPHAN_UPLOAD_GRACE_MS;
      const orphanPaths: string[] = [];

      for (const item of listed ?? []) {
        if (!item?.name) continue;
        const objectPath = `custom/${item.name}`;
        if (referencedPaths.has(objectPath.toLowerCase())) continue;
        const createdMs = item.created_at ? Date.parse(item.created_at) : NaN;
        if (Number.isFinite(createdMs) && createdMs < orphanCutoffMs) {
          orphanPaths.push(objectPath);
        }
      }

      if (orphanPaths.length > 0) {
        const { error: removeErr } = await supabase.storage
          .from(INVITE_STORAGE_BUCKET)
          .remove(orphanPaths);
        if (!removeErr) {
          deletedOrphanFiles = orphanPaths.length;
        }
      }
    } catch {
      // Non-fatal storage sweep error
    }

    return { deletedCount, deletedOrphanFiles };
  }

  async submitRsvp(slug: string, input: CreateRsvpInput): Promise<Rsvp | null> {
    if (!isValidSlugFormat(slug)) return null;
    const supabase = getSupabaseServerClient();
    if (!supabase) return null;

    const { data: partyRow } = await supabase
      .from("parties")
      .select("id")
      .eq("slug", slug)
      .maybeSingle<{ id: string }>();

    if (!partyRow) return null;

    const siblingsCount: SiblingsCount =
      input.status === "going"
        ? [0, 1, 2].includes(Number(input.siblingsCount))
          ? (Number(input.siblingsCount) as SiblingsCount)
          : 0
        : 0;

    const { data: inserted, error } = await supabase
      .from("rsvps")
      .insert({
        party_id: partyRow.id,
        child_name: input.childName.trim().slice(0, 60),
        parent_name: input.parentName.trim().slice(0, 60),
        status: input.status,
        siblings_count: siblingsCount,
        allergies: sanitizeAllergies(input.allergies ?? []),
        dietary_note: (input.dietaryNote ?? "").trim().slice(0, 300),
        message_to_host: (input.messageToHost ?? "").trim().slice(0, 300),
      })
      .select("*")
      .single<RsvpRow>();

    if (error || !inserted) return null;
    return mapRowToRsvp(inserted);
  }
}

class LocalJsonPartyStore implements PartyStore {
  async getPublicPartyBySlug(slug: string): Promise<PublicParty | null> {
    if (!isValidSlugFormat(slug)) return null;
    const db = await readDb();
    const party = db.parties.find((p) => p.slug === slug);
    if (!party) return null;
    const goingChildrenCount = db.rsvps
      .filter((r) => r.partyId === party.id && r.status === "going")
      .reduce((sum, r) => sum + 1 + (r.siblingsCount || 0), 0);
    return toPublicParty(party, goingChildrenCount);
  }

  async getPartyByAdminToken(
    adminToken: string
  ): Promise<AdminPartyView | null> {
    if (!isValidAdminTokenFormat(adminToken)) return null;
    const db = await readDb();
    const party = db.parties.find((p) => p.adminToken === adminToken);
    if (!party) return null;
    const partyRsvps = db.rsvps
      .filter((r) => r.partyId === party.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      party,
      rsvps: partyRsvps,
      stats: computeStats(partyRsvps),
    };
  }

  async createParty(input: CreatePartyInput): Promise<Party> {
    const db = await readDb();
    const now = new Date().toISOString();

    let slug = slugifyParty(input.childName, input.childAge);
    while (db.parties.some((p) => p.slug === slug)) {
      slug = slugifyParty(input.childName, childAgeSafe(input.childAge));
    }

    const party: Party = {
      id: crypto.randomUUID(),
      slug,
      adminToken: crypto.randomUUID(),
      childName: input.childName.trim().slice(0, 50),
      childAge: childAgeSafe(input.childAge),
      themeId: input.themeId,
      customInviteUrl: input.customInviteUrl?.trim() || undefined,
      organiserEmail: input.organiserEmail?.trim().slice(0, 120) || undefined,
      partyDate: input.partyDate,
      startTime: input.startTime,
      endTime: input.endTime || "",
      venueName: input.venueName.trim().slice(0, 100),
      venueAddress: (input.venueAddress ?? "").trim().slice(0, 140),
      postcode: input.postcode.trim().toUpperCase().slice(0, 12),
      organiserName: input.organiserName.trim().slice(0, 60),
      hostNote: (input.hostNote ?? "").trim().slice(0, 500),
      rsvpDeadline: input.rsvpDeadline || undefined,
      interests: sanitizeInterests(input.interests),
      createdAt: now,
      updatedAt: now,
    };

    db.parties.push(party);
    await writeDb(db);
    return party;
  }

  async updatePartyByAdminToken(
    adminToken: string,
    patch: UpdatePartyInput
  ): Promise<AdminPartyView | null> {
    if (!isValidAdminTokenFormat(adminToken) || adminToken === DEMO_ADMIN_TOKEN) {
      return null;
    }
    const db = await readDb();
    const idx = db.parties.findIndex((p) => p.adminToken === adminToken);
    if (idx === -1) return null;

    const current = db.parties[idx];
    const updated: Party = {
      ...current,
      childName:
        patch.childName !== undefined
          ? patch.childName.trim().slice(0, 50)
          : current.childName,
      childAge:
        patch.childAge !== undefined
          ? childAgeSafe(patch.childAge)
          : current.childAge,
      themeId: patch.themeId ?? current.themeId,
      customInviteUrl:
        patch.customInviteUrl !== undefined
          ? patch.customInviteUrl?.trim() || undefined
          : current.customInviteUrl,
      organiserEmail:
        patch.organiserEmail !== undefined
          ? patch.organiserEmail.trim().slice(0, 120) || undefined
          : current.organiserEmail,
      partyDate: patch.partyDate ?? current.partyDate,
      startTime: patch.startTime ?? current.startTime,
      endTime: patch.endTime ?? current.endTime,
      venueName:
        patch.venueName !== undefined
          ? patch.venueName.trim().slice(0, 100)
          : current.venueName,
      venueAddress:
        patch.venueAddress !== undefined
          ? patch.venueAddress.trim().slice(0, 140)
          : current.venueAddress,
      postcode:
        patch.postcode !== undefined
          ? patch.postcode.trim().toUpperCase().slice(0, 12)
          : current.postcode,
      organiserName:
        patch.organiserName !== undefined
          ? patch.organiserName.trim().slice(0, 60)
          : current.organiserName,
      hostNote:
        patch.hostNote !== undefined
          ? patch.hostNote.trim().slice(0, 500)
          : current.hostNote,
      rsvpDeadline:
        patch.rsvpDeadline !== undefined
          ? patch.rsvpDeadline || undefined
          : current.rsvpDeadline,
      interests:
        patch.interests !== undefined
          ? sanitizeInterests(patch.interests)
          : current.interests,
      updatedAt: new Date().toISOString(),
    };

    db.parties[idx] = updated;
    await writeDb(db);

    if (
      patch.customInviteUrl !== undefined &&
      current.customInviteUrl &&
      current.customInviteUrl !== updated.customInviteUrl
    ) {
      await removeCustomInviteAssets([current.customInviteUrl]);
    }

    const partyRsvps = db.rsvps
      .filter((r) => r.partyId === updated.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      party: updated,
      rsvps: partyRsvps,
      stats: computeStats(partyRsvps),
    };
  }

  async deletePartyByAdminToken(adminToken: string): Promise<boolean> {
    if (!isValidAdminTokenFormat(adminToken) || adminToken === DEMO_ADMIN_TOKEN) {
      return false;
    }
    const db = await readDb();
    const target = db.parties.find((p) => p.adminToken === adminToken);
    if (!target) return false;

    db.parties = db.parties.filter((p) => p.id !== target.id);
    db.rsvps = db.rsvps.filter((r) => r.partyId !== target.id);
    await writeDb(db);
    await removeCustomInviteAssets([target.customInviteUrl]);
    return true;
  }

  async deleteRsvpByAdminToken(
    adminToken: string,
    rsvpId: string
  ): Promise<AdminPartyView | null> {
    if (!isValidAdminTokenFormat(adminToken) || adminToken === DEMO_ADMIN_TOKEN) {
      return null;
    }
    const db = await readDb();
    const party = db.parties.find((p) => p.adminToken === adminToken);
    if (!party) return null;

    const beforeLen = db.rsvps.length;
    db.rsvps = db.rsvps.filter(
      (r) => !(r.partyId === party.id && r.id === rsvpId)
    );
    if (db.rsvps.length === beforeLen) return null;

    await writeDb(db);
    return this.getPartyByAdminToken(adminToken);
  }

  async cleanupExpiredParties(
    retentionDays = DATA_RETENTION_DAYS
  ): Promise<{ deletedCount: number; deletedOrphanFiles: number }> {
    const db = await readDb();
    const cutoffDate = getCutoffDateIso(retentionDays);
    const expired = db.parties.filter(
      (p) => p.slug !== DEMO_PARTY_SLUG && p.partyDate < cutoffDate
    );

    let deletedCount = 0;
    if (expired.length > 0) {
      const expiredIds = new Set(expired.map((p) => p.id));
      db.parties = db.parties.filter((p) => !expiredIds.has(p.id));
      db.rsvps = db.rsvps.filter((r) => !expiredIds.has(r.partyId));
      await writeDb(db);
      await removeCustomInviteAssets(expired.map((p) => p.customInviteUrl));
      deletedCount = expired.length;
    }

    // Sweep local orphan files older than 24h in `.data/uploads`
    let deletedOrphanFiles = 0;
    try {
      const referencedLocal = new Set<string>();
      for (const p of db.parties) {
        const fname = extractLocalUploadFilename(p.customInviteUrl);
        if (fname) referencedLocal.add(fname);
      }

      const uploadsDir = path.join(DATA_DIR, "uploads");
      const files = await fs.readdir(uploadsDir).catch(() => [] as string[]);
      const orphanCutoffMs = Date.now() - ORPHAN_UPLOAD_GRACE_MS;

      for (const fname of files) {
        if (referencedLocal.has(fname.toLowerCase())) continue;
        const fullPath = path.join(uploadsDir, fname);
        const stat = await fs.stat(fullPath).catch(() => null);
        if (stat && stat.isFile() && stat.mtimeMs < orphanCutoffMs) {
          await fs.unlink(fullPath).catch(() => {});
          deletedOrphanFiles++;
        }
      }
    } catch {
      // Ignore local sweep errors
    }

    return { deletedCount, deletedOrphanFiles };
  }

  async submitRsvp(slug: string, input: CreateRsvpInput): Promise<Rsvp | null> {
    if (!isValidSlugFormat(slug)) return null;
    const db = await readDb();
    const party = db.parties.find((p) => p.slug === slug);
    if (!party) return null;

    const siblingsCount =
      input.status === "going"
        ? [0, 1, 2].includes(Number(input.siblingsCount))
          ? (Number(input.siblingsCount) as 0 | 1 | 2)
          : 0
        : 0;

    const rsvp: Rsvp = {
      id: crypto.randomUUID(),
      partyId: party.id,
      childName: input.childName.trim().slice(0, 60),
      parentName: input.parentName.trim().slice(0, 60),
      status: input.status,
      siblingsCount,
      allergies: sanitizeAllergies(input.allergies ?? []),
      dietaryNote: (input.dietaryNote ?? "").trim().slice(0, 300),
      messageToHost: (input.messageToHost ?? "").trim().slice(0, 300),
      createdAt: new Date().toISOString(),
    };

    db.rsvps.push(rsvp);
    await writeDb(db);
    return rsvp;
  }
}

function childAgeSafe(age: number): number {
  return Math.min(16, Math.max(1, Number(age) || 6));
}

const supabaseStore = new SupabasePartyStore();
const localStore = new LocalJsonPartyStore();

class AdaptivePartyStore implements PartyStore {
  private active(): PartyStore {
    return getSupabaseServerClient() ? supabaseStore : localStore;
  }

  getPublicPartyBySlug(slug: string) {
    return this.active().getPublicPartyBySlug(slug);
  }
  getPartyByAdminToken(adminToken: string) {
    return this.active().getPartyByAdminToken(adminToken);
  }
  createParty(input: CreatePartyInput) {
    return this.active().createParty(input);
  }
  updatePartyByAdminToken(adminToken: string, patch: UpdatePartyInput) {
    return this.active().updatePartyByAdminToken(adminToken, patch);
  }
  deletePartyByAdminToken(adminToken: string) {
    return this.active().deletePartyByAdminToken(adminToken);
  }
  deleteRsvpByAdminToken(adminToken: string, rsvpId: string) {
    return this.active().deleteRsvpByAdminToken(adminToken, rsvpId);
  }
  cleanupExpiredParties(retentionDays?: number) {
    return this.active().cleanupExpiredParties(retentionDays);
  }
  submitRsvp(slug: string, input: CreateRsvpInput) {
    return this.active().submitRsvp(slug, input);
  }
}

export const partyStore: PartyStore = new AdaptivePartyStore();
