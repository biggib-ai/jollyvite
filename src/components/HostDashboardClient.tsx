"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CalendarOff,
  Check,
  CheckCircle2,
  CircleCheck,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Heart,
  ImagePlus,
  KeyRound,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { InterestIcon } from "@/components/BrandIcons";
import {
  DATA_RETENTION_DAYS,
  DEMO_ADMIN_TOKEN,
  DEMO_PARTY_SLUG,
} from "@/lib/constants";
import {
  InviteShareTone,
  buildD3ReminderMessage,
  buildEveReminderMessage,
  buildThankYouMessage,
  buildWhatsAppDeepLink,
  buildWhatsAppInviteMessage,
  formatTimeRange,
  formatUkDate,
  getOrdinal,
} from "@/lib/helpers";
import { CURATED_INTERESTS, THEME_LIST } from "@/lib/themes";
import { AdminPartyView, ThemeId } from "@/lib/types";

type MessageScenario = "invite" | "d3" | "eve" | "thanks";

interface HostDashboardClientProps {
  initialData: AdminPartyView;
  adminToken: string;
}

export function HostDashboardClient({
  initialData,
  adminToken,
}: HostDashboardClientProps) {
  const [data, setData] = useState<AdminPartyView>(initialData);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isDemoParty =
    adminToken === DEMO_ADMIN_TOKEN || data.party.slug === DEMO_PARTY_SLUG;

  const [scenario, setScenario] = useState<MessageScenario>(
    initialData.rsvps.length > 0 ? "d3" : "invite"
  );
  const [inviteTone, setInviteTone] = useState<InviteShareTone>("group");
  const [customDraft, setCustomDraft] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Per-row guest RSVP removal state (for accidental duplicates or guest withdrawal)
  const [confirmRsvpId, setConfirmRsvpId] = useState<string | null>(null);
  const [removingRsvpId, setRemovingRsvpId] = useState<string | null>(null);

  // 2-Step UK GDPR Instant Party Deletion state
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletedSuccess, setDeletedSuccess] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Editable party details state
  const [childName, setChildName] = useState(data.party.childName);
  const [childAge, setChildAge] = useState(data.party.childAge);
  const [themeId, setThemeId] = useState<ThemeId>(data.party.themeId);
  const [customInviteUrl, setCustomInviteUrl] = useState<string>(
    data.party.customInviteUrl ?? ""
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [partyDate, setPartyDate] = useState(data.party.partyDate);
  const [startTime, setStartTime] = useState(data.party.startTime);
  const [endTime, setEndTime] = useState(data.party.endTime);
  const [venueName, setVenueName] = useState(data.party.venueName);
  const [venueAddress, setVenueAddress] = useState(data.party.venueAddress);
  const [postcode, setPostcode] = useState(data.party.postcode);
  const [organiserName, setOrganiserName] = useState(data.party.organiserName);
  const [hostNote, setHostNote] = useState(data.party.hostNote);
  const [interests, setInterests] = useState<string[]>(data.party.interests);
  const [customTagInput, setCustomTagInput] = useState("");

  const { party, rsvps, stats } = data;

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  const publicInviteUrl = `${origin}/p/${party.slug}`;
  const cardDownloadHref = `/api/invite-card/${encodeURIComponent(party.slug)}?download=1&v=${encodeURIComponent(party.updatedAt)}`;

  const defaultTemplateMessage =
    scenario === "invite"
      ? buildWhatsAppInviteMessage(party, publicInviteUrl, inviteTone)
      : scenario === "d3"
        ? buildD3ReminderMessage(party, publicInviteUrl)
        : scenario === "eve"
          ? buildEveReminderMessage(party, publicInviteUrl)
          : buildThankYouMessage(party);

  const activeMessage = customDraft ?? defaultTemplateMessage;

  function selectScenario(next: MessageScenario) {
    setScenario(next);
    setCustomDraft(null);
  }

  function selectInviteTone(next: InviteShareTone) {
    setInviteTone(next);
    setCustomDraft(null);
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      // Ignore clipboard failures
    }
  }

  function toggleInterest(tag: string) {
    setInterests((prev) => {
      if (prev.includes(tag)) return prev.filter((x) => x !== tag);
      if (prev.length >= 20) return prev;
      return [...prev, tag];
    });
  }

  function addCustomTag() {
    const clean = customTagInput.trim().slice(0, 40);
    if (!clean || interests.length >= 20) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setCustomTagInput("");
  }

  function sanitizeCsvCell(raw: string | number): string {
    const str = String(raw ?? "");
    // Prevent CSV / Excel formula injection when opening guest exports in spreadsheets
    const safeFormula = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safeFormula.replace(/"/g, '""')}"`;
  }

  function handleExportCsv() {
    const header = [
      "Child Name",
      "Parent / Carer",
      "Status",
      "Extra Siblings",
      "Total Kids in Family",
      "Food Allergies",
      "Dietary Note",
      "Message to Organiser",
    ];
    const rows = rsvps.map((r) => [
      r.childName,
      r.parentName,
      r.status === "going"
        ? "Going"
        : r.status === "maybe"
          ? "Maybe"
          : "Can't make it",
      r.status === "going" ? r.siblingsCount : 0,
      r.status === "going" ? 1 + (r.siblingsCount || 0) : 0,
      r.allergies.join("; "),
      r.dietaryNote,
      r.messageToHost,
    ]);

    const csvBody = [header, ...rows]
      .map((row) => row.map(sanitizeCsvCell).join(","))
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csvBody}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${party.slug}-guest-allergy-list.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleRemoveRsvp(rsvpId: string) {
    if (isDemoParty) return;
    setRemovingRsvpId(rsvpId);
    try {
      const res = await fetch(
        `/api/manage/${encodeURIComponent(adminToken)}/rsvps/${encodeURIComponent(rsvpId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const updated = (await res.json()) as AdminPartyView;
        setData(updated);
        setConfirmRsvpId(null);
      }
    } finally {
      setRemovingRsvpId(null);
    }
  }

  async function handleCustomImageUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isDemoParty) return;
    setUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Please choose an image under 5 MB.");
      return;
    }
    setUploadingImage(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload-invite", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (res.ok && json.url) {
        setCustomInviteUrl(json.url);
      } else {
        setUploadError(json.error || "Could not upload image.");
      }
    } catch {
      setUploadError("Network error while uploading image.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveEdits(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoParty) return;
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = await fetch(
        `/api/manage/${encodeURIComponent(adminToken)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            childName,
            childAge,
            themeId,
            customInviteUrl: customInviteUrl || null,
            partyDate,
            startTime,
            endTime,
            venueName,
            venueAddress,
            postcode,
            organiserName,
            hostNote,
            interests,
          }),
        }
      );
      const payload = (await res.json().catch(() => ({}))) as AdminPartyView & {
        error?: string;
      };
      if (res.ok && payload.party) {
        setData(payload);
        setCustomDraft(null);
        setEditing(false);
        setSaveMessage("Party details updated!");
        setTimeout(() => setSaveMessage(null), 3000);
      } else {
        setSaveError(
          payload.error || "Could not save party changes. Please try again."
        );
      }
    } catch {
      setSaveError("Network error — please check your connection.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteParty() {
    if (isDemoParty) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(
        `/api/manage/${encodeURIComponent(adminToken)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setDeleteError(
          err.error || "Could not delete party right now. Please try again."
        );
        setDeleting(false);
        return;
      }

      // Remove deleted party from browser localStorage auto-recovery list
      try {
        const raw = localStorage.getItem("jollyvite_host_parties");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter(
              (item) => item?.adminToken !== adminToken
            );
            localStorage.setItem(
              "jollyvite_host_parties",
              JSON.stringify(filtered)
            );
            window.dispatchEvent(new Event("storage"));
          }
        }
      } catch {
        // Ignore storage errors
      }

      setDeletedSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setDeleteError("Network error — please try again.");
      setDeleting(false);
    }
  }

  if (deletedSuccess) {
    return (
      <div className="rounded-3xl bg-white border border-stone-200 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-xs space-y-4">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900">
          Party & all guest data deleted
        </h1>
        <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
          {party.childName}’s invite page, all guest RSVPs, allergy notes, and
          any uploaded images have been permanently erased from Jollyvite.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 px-5 py-3 text-sm font-bold text-stone-800"
          >
            Back to Homepage
          </Link>
          <Link
            href="/create"
            className="rounded-2xl bg-emerald-700 hover:bg-emerald-800 px-5 py-3 text-sm font-bold text-white"
          >
            Create a New Invite
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Read-Only Public Demo Banner */}
      {isDemoParty && (
        <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-sky-950">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Eye className="h-4 w-4 text-sky-700 shrink-0" />
            <span>
              <strong>Interactive Demo Dashboard (Read-Only):</strong> Explore
              how headcounts, allergy alerts, and WhatsApp reminders work!
            </span>
          </span>
          <Link
            href="/create"
            className="rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-1 text-xs font-bold transition-colors"
          >
            Create Your Free Invite →
          </Link>
        </div>
      )}

      {/* Header Summary Card */}
      <div className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-950 px-3 py-0.5 text-xs font-bold">
            {isDemoParty
              ? "Sample Organiser Dashboard"
              : "Organiser Dashboard • Private"}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 pt-1">
            {party.childName}’s {getOrdinal(party.childAge)} Birthday Party
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            {formatUkDate(party.partyDate)} •{" "}
            {formatTimeRange(party.startTime, party.endTime)}
          </p>
          <p className="text-xs sm:text-sm text-stone-500">
            {party.venueName}, {party.postcode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {!isDemoParty && (
            <>
              <button
                type="button"
                onClick={() =>
                  copyText("manageUrl", `${origin}/manage/${adminToken}`)
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100/80 px-3 py-2.5 text-xs sm:text-sm font-bold text-amber-950 cursor-pointer"
              >
                {copiedKey === "manageUrl" ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700 shrink-0" />
                    Manage Link Copied
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4 text-amber-800 shrink-0" />
                    Copy Manage Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-stone-800 cursor-pointer"
              >
                <Edit3 className="h-4 w-4 text-stone-600 shrink-0" />
                {editing ? "Close Editor" : "Edit Party"}
              </button>
            </>
          )}

          <Link
            href={`/p/${party.slug}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs sm:text-sm font-bold"
          >
            Guest Page
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {saveMessage && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          {saveMessage}
        </div>
      )}

      {/* Collapsible Edit Party Form (Non-Demo Only) */}
      {editing && !isDemoParty && (
        <form
          onSubmit={handleSaveEdits}
          className="rounded-3xl bg-white border-2 border-emerald-600/40 p-5 sm:p-7 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-stone-900">
              Edit Party Details
            </h2>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Child’s Name
              </label>
              <input
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Turning Age
              </label>
              <input
                type="number"
                min={1}
                max={16}
                required
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Theme Pack
              </label>
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ThemeId)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base sm:text-sm"
              >
                {THEME_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-700">
              {customInviteUrl
                ? "Using your custom uploaded invite image"
                : "Or upload your own JPG, PNG, or WebP invite image"}
            </span>
            <div className="flex items-center gap-2">
              {customInviteUrl && (
                <button
                  type="button"
                  onClick={() => setCustomInviteUrl("")}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Use Theme Instead
                </button>
              )}
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-800 cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5 text-emerald-700" />
                {uploadingImage
                  ? "Uploading…"
                  : customInviteUrl
                    ? "Replace Image"
                    : "Upload Image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCustomImageUpload}
                  disabled={uploadingImage}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {uploadError && (
            <p className="text-xs font-semibold text-rose-700">{uploadError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="min-w-0">
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Party Date
              </label>
              <input
                type="date"
                required
                value={partyDate}
                onChange={(e) => setPartyDate(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div className="grid grid-cols-2 sm:contents gap-3">
              <div className="min-w-0">
                <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                  Finish Time
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Venue Name
              </label>
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Street / Town
              </label>
              <input
                type="text"
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Postcode
              </label>
              <input
                type="text"
                required
                value={postcode}
                onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Organiser Name
              </label>
              <input
                type="text"
                required
                value={organiserName}
                onChange={(e) => setOrganiserName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600 mb-1">
                Host Note
              </label>
              <input
                type="text"
                value={hostNote}
                onChange={(e) => setHostNote(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-stone-600">
              Favourites / Gift Idea Tags (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CURATED_INTERESTS.map((label) => {
                const active = interests.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleInterest(label)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer ${
                      active
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : "bg-stone-50 text-stone-700 border-stone-200"
                    }`}
                  >
                    <InterestIcon
                      interest={label}
                      className={`h-3 w-3 ${active ? "text-amber-300" : "text-stone-500"}`}
                    />
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add custom gift tag…"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomTag();
                  }
                }}
                className="flex-1 min-w-0 rounded-xl border border-stone-300 px-3 py-2 text-base sm:text-sm"
              />
              <button
                type="button"
                onClick={addCustomTag}
                className="inline-flex items-center gap-1 rounded-xl bg-stone-800 text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            {interests.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {interests.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-950 px-2.5 py-0.5 text-xs font-bold"
                  >
                    <InterestIcon
                      interest={tag}
                      className="h-3 w-3 text-amber-800"
                    />
                    {tag}
                    <button
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className="hover:text-rose-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {saveError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-800">
              {saveError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-5 py-2.5 text-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {/* Headcount KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="col-span-2 rounded-3xl bg-emerald-800 text-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
              Total Children Coming
            </span>
            <Users className="h-5 w-5 text-amber-300 shrink-0" />
          </div>
          <p className="font-display text-4xl font-extrabold mt-2">
            {stats.totalChildrenHeadcount}
          </p>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            {stats.goingPartyKids} invited{" "}
            {stats.goingPartyKids === 1 ? "child" : "children"} +{" "}
            {stats.goingSiblings}{" "}
            {stats.goingSiblings === 1 ? "sibling" : "siblings"} (for party bags
            & catering)
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Maybe
          </span>
          <p className="font-display text-3xl font-extrabold text-amber-600 mt-2">
            {stats.maybeResponses}
          </p>
          <p className="text-xs text-stone-500 mt-1">Not sure yet</p>
        </div>

        <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Can’t Make It
          </span>
          <p className="font-display text-3xl font-extrabold text-stone-500 mt-2">
            {stats.declinedResponses}
          </p>
          <p className="text-xs text-stone-500 mt-1">Declined</p>
        </div>
      </div>

      {/* Highlighted Allergy & Dietary Summary Alert Box */}
      {stats.allergyAlerts.length > 0 ? (
        <section className="rounded-3xl bg-rose-50 border-2 border-rose-300 p-5 sm:p-6 space-y-3.5 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-200 text-rose-900">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-rose-950">
                Allergy & Dietary Summary ({stats.allergyAlerts.length}{" "}
                {stats.allergyAlerts.length === 1 ? "child" : "children"})
              </h2>
              <p className="text-xs sm:text-sm text-rose-800">
                Keep handy when ordering birthday cake, platters, and party
                bags — always double-check severe allergies directly with
                parents.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stats.allergyAlerts.map((alert) => (
              <div
                key={alert.rsvpId}
                className="rounded-2xl bg-white border border-rose-200 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-extrabold text-stone-900 text-sm sm:text-base">
                    {alert.childName}{" "}
                    <span className="font-normal text-xs text-stone-500">
                      ({alert.parentName})
                    </span>
                  </p>
                  {alert.status === "maybe" && (
                    <span className="rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[11px] font-bold">
                      Maybe
                    </span>
                  )}
                </div>

                {alert.allergies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {alert.allergies.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-rose-100 text-rose-900 px-2.5 py-0.5 text-xs font-bold"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                )}

                {alert.dietaryNote && (
                  <p className="text-xs sm:text-sm text-stone-700 pt-0.5">
                    “{alert.dietaryNote}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-emerald-50/70 border border-emerald-200 p-5 flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-emerald-700 shrink-0" />
          <div>
            <h2 className="font-bold text-sm sm:text-base text-stone-900">
              No food allergies or dietary notes reported yet
            </h2>
            <p className="text-xs text-stone-600">
              Any nut, dairy, egg, gluten, vegetarian or halal notes ticked by
              parents will appear highlighted right here.
            </p>
          </div>
        </section>
      )}

      {/* Effortless 3-Step WhatsApp Message & Reminder Builder */}
      <section className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4 print:hidden">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-stone-900">
            WhatsApp Messages & Reminders
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
            Pick when you’re messaging, tweak any word if you like, and tap{" "}
            <strong>Send on WhatsApp</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(
            [
              {
                id: "invite",
                icon: Send,
                title: "1. Send Invite",
                subtitle: "Share party link with parents",
              },
              {
                id: "d3",
                icon: BellRing,
                title: "2. Final Numbers",
                subtitle: "Polite nudge 3 days before",
              },
              {
                id: "eve",
                icon: MapPin,
                title: "3. Party-Eve Postcode",
                subtitle: "Pin time & address",
              },
              {
                id: "thanks",
                icon: Heart,
                title: "4. Thank You",
                subtitle: "Send after the party ends",
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = scenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectScenario(item.id)}
                className={`text-left rounded-2xl p-3.5 border-2 transition-all cursor-pointer ${
                  active
                    ? "border-emerald-700 bg-emerald-50/60 shadow-2xs"
                    : "border-stone-200 hover:border-stone-300 bg-stone-50/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold text-xs sm:text-sm text-stone-900">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-emerald-700" : "text-stone-500"
                      }`}
                    />
                    {item.title}
                  </span>
                  {active && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-white shrink-0">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-stone-500 mt-1">
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {scenario === "invite" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone-50 border border-stone-200/80 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-stone-700">
              Who are you sending this invite to?
            </span>
            <div className="inline-flex rounded-xl bg-stone-200/70 p-0.5">
              <button
                type="button"
                onClick={() => selectInviteTone("group")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  inviteTone === "group"
                    ? "bg-white text-stone-900 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Class Group
              </button>
              <button
                type="button"
                onClick={() => selectInviteTone("personal")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  inviteTone === "personal"
                    ? "bg-white text-stone-900 shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                1-to-1 Friend
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <label
              htmlFor="whatsappDraftBox"
              className="text-xs font-bold text-stone-600"
            >
              Message text (tap inside to edit before sending)
            </label>
            {customDraft !== null && (
              <button
                type="button"
                onClick={() => setCustomDraft(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset wording
              </button>
            )}
          </div>
          <textarea
            id="whatsappDraftBox"
            rows={6}
            value={activeMessage}
            onChange={(e) => setCustomDraft(e.target.value)}
            className="w-full rounded-2xl bg-[#F4FAF6] border border-emerald-300/90 p-3.5 sm:p-4 text-base sm:text-sm text-stone-900 leading-relaxed focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={buildWhatsAppDeepLink(activeMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-stone-950 font-extrabold px-5 py-3.5 text-sm sm:text-base shadow-xs transition-colors"
          >
            <MessageCircle className="h-5 w-5 shrink-0" />
            Send on WhatsApp
          </a>

          <button
            type="button"
            onClick={() => copyText("msg", activeMessage)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold px-5 py-3.5 text-sm sm:text-base cursor-pointer transition-colors"
          >
            {copiedKey === "msg" ? (
              <>
                <Check className="h-4 w-4 text-amber-300 shrink-0" />
                Message Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" />
                Copy Message
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-100 text-xs">
          <button
            type="button"
            onClick={() => copyText("linkOnly", publicInviteUrl)}
            className="inline-flex items-center gap-1.5 font-bold text-stone-600 hover:text-stone-900 py-1 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedKey === "linkOnly"
              ? "Invite link copied!"
              : "Copy invite link only"}
          </button>

          <a
            href={cardDownloadHref}
            download={`${party.slug}-invite.png`}
            className="inline-flex items-center gap-1.5 font-bold text-emerald-800 hover:text-emerald-950 py-1"
          >
            <Download className="h-3.5 w-3.5" />
            Download Printable Invite
          </a>
        </div>
      </section>

      {/* Guest Responses: Mobile Cards (<sm) + Desktop Table (sm+) + Venue CSV/Print */}
      <section className="rounded-3xl bg-white border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-stone-900">
              Guest Responses ({rsvps.length})
            </h2>
            <p className="text-xs text-stone-500">
              Newest first • Handy for venue catering & party bags
            </p>
          </div>

          {rsvps.length > 0 && (
            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-bold text-stone-800 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3 py-2 text-xs font-bold text-stone-800 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-stone-600 shrink-0" />
                Print List
              </button>
            </div>
          )}
        </div>

        {rsvps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-10 px-4 text-center space-y-2">
            <p className="font-bold text-stone-700">No RSVPs yet!</p>
            <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto">
              Share your invite link in WhatsApp above and responses will appear
              here automatically.
            </p>
          </div>
        ) : (
          <>
            <div className="sm:hidden space-y-3">
              {rsvps.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-stone-200 bg-[#FFFDFB] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-stone-900 text-base">
                        {r.childName}
                      </p>
                      <p className="text-xs text-stone-500">
                        Parent: {r.parentName}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {r.status === "going" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 px-2.5 py-0.5 text-xs font-bold">
                          <CircleCheck className="h-3.5 w-3.5 text-emerald-700" />
                          Going
                        </span>
                      ) : r.status === "maybe" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-xs font-bold">
                          <Clock className="h-3.5 w-3.5 text-amber-700" />
                          Maybe
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-600 px-2.5 py-0.5 text-xs font-bold">
                          <CalendarOff className="h-3.5 w-3.5 text-stone-500" />
                          Can’t make it
                        </span>
                      )}

                      {r.status === "going" && r.siblingsCount > 0 && (
                        <span className="rounded-full bg-stone-100 text-stone-700 px-2 py-0.5 text-[11px] font-semibold">
                          {r.siblingsCount === 2
                            ? "+2+ siblings"
                            : "+1 sibling"}
                        </span>
                      )}
                    </div>
                  </div>

                  {(r.allergies.length > 0 || r.dietaryNote) && (
                    <div className="rounded-xl bg-rose-50/80 border border-rose-200/80 p-2.5 space-y-1">
                      {r.allergies.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {r.allergies.map((a) => (
                            <span
                              key={a}
                              className="rounded-full bg-rose-100 text-rose-900 px-2 py-0.5 text-[11px] font-bold"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      )}
                      {r.dietaryNote && (
                        <p className="text-xs text-rose-900">{r.dietaryNote}</p>
                      )}
                    </div>
                  )}

                  {r.messageToHost && (
                    <p className="text-xs text-stone-600 italic">
                      “{r.messageToHost}”
                    </p>
                  )}

                  {!isDemoParty && (
                    <div className="pt-1 border-t border-stone-100 flex justify-end print:hidden">
                      {confirmRsvpId === r.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <span className="text-rose-800 font-semibold">
                            Remove {r.childName}?
                          </span>
                          <button
                            type="button"
                            disabled={removingRsvpId === r.id}
                            onClick={() => handleRemoveRsvp(r.id)}
                            className="rounded-lg bg-rose-700 text-white px-2.5 py-1 font-bold cursor-pointer disabled:opacity-60"
                          >
                            {removingRsvpId === r.id ? "…" : "Yes"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRsvpId(null)}
                            className="rounded-lg border border-stone-300 bg-white px-2 py-1 font-semibold text-stone-700 cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRsvpId(r.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-400 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    <th className="py-2.5 pr-4">Child & Parent</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Siblings</th>
                    <th className="py-2.5 px-3">Allergies / Dietary</th>
                    <th className="py-2.5 pl-3">Note</th>
                    {!isDemoParty && (
                      <th className="py-2.5 pl-2 text-right print:hidden">
                        Action
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {rsvps.map((r) => (
                    <tr key={r.id} className="align-top">
                      <td className="py-3.5 pr-4">
                        <p className="font-bold text-stone-900">{r.childName}</p>
                        <p className="text-xs text-stone-500">{r.parentName}</p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {r.status === "going" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 px-2.5 py-0.5 text-xs font-bold">
                            <CircleCheck className="h-3.5 w-3.5 text-emerald-700" />
                            Going
                          </span>
                        ) : r.status === "maybe" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-xs font-bold">
                            <Clock className="h-3.5 w-3.5 text-amber-700" />
                            Maybe
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 text-stone-600 px-2.5 py-0.5 text-xs font-bold">
                            <CalendarOff className="h-3.5 w-3.5 text-stone-500" />
                            Can’t make it
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-xs font-semibold text-stone-700">
                        {r.status === "going" && r.siblingsCount > 0
                          ? r.siblingsCount === 2
                            ? "+2+ siblings"
                            : "+1 sibling"
                          : "—"}
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        {r.allergies.length > 0 || r.dietaryNote ? (
                          <div className="space-y-1">
                            <div className="flex flex-wrap gap-1">
                              {r.allergies.map((a) => (
                                <span
                                  key={a}
                                  className="rounded-full bg-rose-100 text-rose-900 px-2 py-0.5 text-[11px] font-bold"
                                >
                                  {a}
                                </span>
                              ))}
                            </div>
                            {r.dietaryNote && (
                              <p className="text-xs text-rose-900">
                                {r.dietaryNote}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-stone-400">None</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 text-xs text-stone-600 max-w-xs">
                        {r.messageToHost || "—"}
                      </td>
                      {!isDemoParty && (
                        <td className="py-3.5 pl-2 text-right whitespace-nowrap print:hidden">
                          {confirmRsvpId === r.id ? (
                            <span className="inline-flex items-center gap-1.5 text-xs">
                              <button
                                type="button"
                                disabled={removingRsvpId === r.id}
                                onClick={() => handleRemoveRsvp(r.id)}
                                className="rounded-lg bg-rose-700 text-white px-2 py-1 font-bold cursor-pointer disabled:opacity-60"
                              >
                                {removingRsvpId === r.id ? "…" : "Delete"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRsvpId(null)}
                                className="rounded-lg border border-stone-300 bg-white px-2 py-1 font-semibold text-stone-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRsvpId(r.id)}
                              title="Remove duplicate or withdrawn RSVP"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-stone-400 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* UK GDPR Instant Data Erasure Control (Hidden on Public Demo) */}
      {!isDemoParty && (
        <section className="rounded-3xl bg-stone-100/80 border border-stone-200 p-5 sm:p-6 space-y-3 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-stone-900">
                Privacy & Party Data Control
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                All party details, guest RSVPs, and allergy notes are
                automatically erased {DATA_RETENTION_DAYS} days after the party
                date — or you can delete everything immediately below.
              </p>
            </div>

            {!confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-800 px-4 py-2.5 text-xs sm:text-sm font-bold shrink-0 cursor-pointer transition-colors"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                Delete Party & All Guest Data
              </button>
            )}
          </div>

          {confirmingDelete && (
            <div className="rounded-2xl bg-rose-50 border border-rose-300 p-4 space-y-3">
              <p className="text-xs sm:text-sm font-semibold text-rose-950">
                Are you sure? This permanently deletes {party.childName}’s
                invite link, all {rsvps.length} guest{" "}
                {rsvps.length === 1 ? "RSVP" : "RSVPs"}, allergy notes, and any
                uploaded invite image. This cannot be undone.
              </p>
              {deleteError && (
                <p className="text-xs font-bold text-rose-800">{deleteError}</p>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteParty}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting
                    ? "Deleting Everything…"
                    : "Yes, Permanently Delete Everything"}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setConfirmingDelete(false);
                    setDeleteError(null);
                  }}
                  className="rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
