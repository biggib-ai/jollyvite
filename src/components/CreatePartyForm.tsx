"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  ExternalLink,
  Gift,
  Heart,
  ImagePlus,
  KeyRound,
  Mail,
  MessageCircle,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Users,
  User,
  X,
} from "lucide-react";
import { InviteCardArtwork } from "@/components/InviteCardArtwork";
import { InterestIcon, ThemeBadgeIcon } from "@/components/BrandIcons";
import { BotProtectionFields } from "@/components/TurnstileField";
import { trackJollyviteEvent } from "@/lib/analytics";
import {
  InviteShareTone,
  buildHostBackupMailtoHref,
  buildHostSelfSaveMessage,
  buildWhatsAppDeepLink,
  buildWhatsAppInviteMessage,
  getOrdinal,
} from "@/lib/helpers";
import { CURATED_INTERESTS, THEME_LIST } from "@/lib/themes";
import { ThemeId } from "@/lib/types";

const NO_PRESENTS_PHRASE =
  "No presents please — having your little one celebrate with us is plenty!";

type GiftPreference = "skip" | "no-presents" | "ideas";

interface CreatedResult {
  slug: string;
  adminToken: string;
  updatedAt?: string;
  backupEmailSent?: boolean;
}

export function CreatePartyForm() {
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState<number>(6);
  const [themeId, setThemeId] = useState<ThemeId>("dino-roar");
  const [customInviteUrl, setCustomInviteUrl] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [partyDate, setPartyDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("14:00");
  const [endTime, setEndTime] = useState<string>("16:00");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [organiserName, setOrganiserName] = useState("");
  const [organiserEmail, setOrganiserEmail] = useState("");
  const [hostNote, setHostNote] = useState("");
  const [rsvpDeadline, setRsvpDeadline] = useState("");
  const [giftPreference, setGiftPreference] = useState<GiftPreference>("skip");
  const [interests, setInterests] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareTone, setShareTone] = useState<InviteShareTone>("group");
  const [showMobilePreview, setShowMobilePreview] = useState(true);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [showAllInterests, setShowAllInterests] = useState(false);

  const filledOptionalCount = [
    venueAddress.trim(),
    hostNote.trim(),
    rsvpDeadline.trim(),
    organiserEmail.trim(),
  ].filter(Boolean).length;

  function handleSelectGiftPreference(next: GiftPreference) {
    setGiftPreference(next);
    if (next === "no-presents") {
      setInterests([]);
      setShowOptionalDetails(true);
      setHostNote((prev) => {
        if (prev.toLowerCase().includes("no presents")) return prev;
        return prev.trim()
          ? `${prev.trim()} ${NO_PRESENTS_PHRASE}`
          : NO_PRESENTS_PHRASE;
      });
    } else {
      setHostNote((prev) =>
        prev.replace(NO_PRESENTS_PHRASE, "").replace(/\s{2,}/g, " ").trim()
      );
      if (next === "skip") {
        setInterests([]);
      }
    }
  }

  function toggleInterest(label: string) {
    setInterests((prev) => {
      if (prev.includes(label)) {
        return prev.filter((item) => item !== label);
      }
      if (prev.length >= 20) return prev;
      return [...prev, label];
    });
  }

  function addCustomInterest() {
    const clean = customTagInput.trim().slice(0, 40);
    if (!clean || interests.length >= 20) return;
    const exists = interests.some(
      (item) => item.toLowerCase() === clean.toLowerCase()
    );
    if (!exists) {
      setInterests((prev) => [...prev, clean]);
    }
    setCustomTagInput("");
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2400);
    } catch {
      // Fallback ignored
    }
  }

  async function handleCustomImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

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
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setUploadError(data.error || "Could not upload image.");
        return;
      }
      setCustomInviteUrl(data.url);
    } catch {
      setUploadError("Upload failed — please check your connection.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (giftPreference === "ideas" && interests.length === 0) {
      setError(
        "Please tap at least one gift idea tag above (or switch to ‘Leave blank’)."
      );
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/parties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName,
          childAge,
          themeId,
          customInviteUrl: customInviteUrl || undefined,
          organiserEmail: organiserEmail.trim() || undefined,
          partyDate,
          startTime,
          endTime,
          venueName,
          venueAddress,
          postcode,
          organiserName,
          hostNote,
          rsvpDeadline,
          interests: giftPreference === "ideas" ? interests : [],
          website: honeypot,
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const data = (await res.json()) as {
        slug?: string;
        adminToken?: string;
        updatedAt?: string;
        backupEmailSent?: boolean;
        error?: string;
      };

      if (!res.ok || !data.slug || !data.adminToken) {
        setError(data.error || "Please check all required fields.");
        setSubmitting(false);
        return;
      }

      // Save host magic link locally on this device as an extra backup
      try {
        const savedRaw = localStorage.getItem("jollyvite_host_parties");
        const savedList = savedRaw ? JSON.parse(savedRaw) : [];
        savedList.unshift({
          childName,
          slug: data.slug,
          adminToken: data.adminToken,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem(
          "jollyvite_host_parties",
          JSON.stringify(savedList.slice(0, 10))
        );
        window.dispatchEvent(new Event("storage"));
      } catch {
        // Ignore private browsing storage restrictions
      }

      setCreated({
        slug: data.slug,
        adminToken: data.adminToken,
        updatedAt: data.updatedAt,
        backupEmailSent: data.backupEmailSent,
      });
      trackJollyviteEvent("party_created", {
        themeId,
        customUpload: Boolean(customInviteUrl),
        giftPreference,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error — please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Output & Sharing Screen once created!
  if (created) {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    const publicInviteUrl = `${origin}/p/${created.slug}`;
    const secretManageUrl = `${origin}/manage/${created.adminToken}`;
    const vQuery = created.updatedAt
      ? `?v=${encodeURIComponent(created.updatedAt)}`
      : "";
    const pngPreviewUrl = `/api/invite-card/${encodeURIComponent(created.slug)}${vQuery}`;
    const pngDownloadUrl = `/api/invite-card/${encodeURIComponent(created.slug)}?download=1${
      created.updatedAt ? `&v=${encodeURIComponent(created.updatedAt)}` : ""
    }`;

    const whatsappInviteText = buildWhatsAppInviteMessage(
      {
        childName,
        childAge,
        partyDate,
        startTime,
        endTime,
        venueName,
        postcode: postcode.toUpperCase(),
        organiserName,
      },
      publicInviteUrl,
      shareTone
    );
    const whatsappShareHref = buildWhatsAppDeepLink(whatsappInviteText);

    const selfSaveText = buildHostSelfSaveMessage(
      childName,
      secretManageUrl,
      publicInviteUrl
    );
    const selfSaveWhatsappHref = buildWhatsAppDeepLink(selfSaveText);
    const selfSaveMailtoHref = buildHostBackupMailtoHref(
      childName,
      secretManageUrl,
      publicInviteUrl
    );

    async function handleNativeBackupShare() {
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          await navigator.share({
            title: `Jollyvite Organiser Link — ${childName}’s Party`,
            text: selfSaveText,
          });
          return;
        } catch {
          // User cancelled share sheet or unsupported — fallback to copy
        }
      }
      await copyText("manage", secretManageUrl);
    }

    return (
      <div className="space-y-8">
        {/* Celebratory Banner */}
        <div className="rounded-3xl bg-emerald-800 text-white p-6 sm:p-8 shadow-lg space-y-3 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1 text-xs font-bold text-amber-300">
            <Sparkles className="h-4 w-4" />
            Party Invite Ready!
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
            {childName}’s {getOrdinal(childAge)} Birthday Invite is Live
          </h1>
          <p className="text-emerald-100 text-sm sm:text-base max-w-xl mx-auto">
            Step 1: Keep a backup of your private organiser link. Step 2: Share
            the invite with class parents or close friends!
          </p>
        </div>

        {/* Step 1: Secret Organiser Link Box (3-Layer Safety Net!) */}
        <section className="rounded-3xl bg-amber-50 border-2 border-amber-300 p-5 sm:p-7 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-200 text-amber-950">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-stone-900">
                  1. Keep your secret Organiser Link safe
                </h2>
                <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                  Auto-saved on this device
                </span>
                {created.backupEmailSent && organiserEmail.trim() && (
                  <span className="rounded-full bg-sky-100 border border-sky-300 px-2.5 py-0.5 text-[11px] font-bold text-sky-900">
                    Emailed to {organiserEmail.trim()}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-stone-700 mt-0.5">
                We’ve already bookmarked this party in your current browser —
                plus pick any backup below so you can check RSVPs & allergies
                anytime. <strong>Don’t post this link in the group chat!</strong>
              </p>
              {organiserEmail.trim() && !created.backupEmailSent && (
                <p className="text-xs font-semibold text-amber-900 bg-amber-100/80 border border-amber-300 rounded-xl px-3 py-2 mt-2">
                  Note: Automatic email delivery wasn’t available just now —
                  please tap <strong>Save to WhatsApp</strong> or{" "}
                  <strong>Email to Myself</strong> below so you keep a backup of
                  your link.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            <a
              href={selfSaveWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] text-stone-950 font-extrabold px-4 py-3 text-xs sm:text-sm shadow-xs transition-colors"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              Save to WhatsApp
            </a>

            <a
              href={selfSaveMailtoHref}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-stone-50 text-stone-900 border border-amber-300 font-bold px-4 py-3 text-xs sm:text-sm transition-colors"
            >
              <Mail className="h-4 w-4 text-amber-800 shrink-0" />
              Email to Myself
            </a>

            <button
              type="button"
              onClick={handleNativeBackupShare}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-stone-50 text-stone-900 border border-amber-300 font-bold px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4 text-stone-600 shrink-0" />
              Save to Notes / Share
            </button>

            <button
              type="button"
              onClick={() => copyText("manage", secretManageUrl)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white hover:bg-stone-50 text-stone-900 border border-amber-300 font-bold px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {copiedKey === "manage" ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-stone-600 shrink-0" />
                  Copy Link
                </>
              )}
            </button>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 border-t border-amber-200/80">
            <span className="truncate max-w-xs sm:max-w-md font-mono">
              {secretManageUrl}
            </span>
            <Link
              href={`/manage/${created.adminToken}`}
              className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
            >
              Open Host Dashboard
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Step 2: Share Invite with Parents + Download PNG */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* WhatsApp Share Controls */}
          <section className="lg:col-span-7 rounded-3xl bg-white border border-stone-200 p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  2. Share with Parents
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900 mt-1">
                  {shareTone === "group"
                    ? "Send to your school WhatsApp group"
                    : "Send 1-to-1 to invited parents"}
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  {shareTone === "group"
                    ? `Parents tap the link to RSVP in 10 seconds, add to calendar, and see ${childName}’s gift ideas.`
                    : "Inviting ~10 close friends? WhatsApp lets you tick up to 5 parents at once when you tap Share below."}
                </p>
              </div>

              {/* Group Chat vs 1-to-1 Personal Tone Switch */}
              <div className="inline-flex shrink-0 rounded-xl bg-stone-100 p-1 self-start">
                <button
                  type="button"
                  onClick={() => setShareTone("group")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    shareTone === "group"
                      ? "bg-white text-stone-900 shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Class Group
                </button>
                <button
                  type="button"
                  onClick={() => setShareTone("personal")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    shareTone === "personal"
                      ? "bg-white text-stone-900 shadow-2xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  1-to-1 DM
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-5 py-4 text-base shadow-sm transition-colors"
              >
                <MessageCircle className="h-5 w-5" />
                Share Invite on WhatsApp
              </a>

              <button
                type="button"
                onClick={() => copyText("whatsappMsg", whatsappInviteText)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-stone-100 hover:bg-stone-200/80 text-stone-900 font-bold px-5 py-3.5 text-sm transition-colors cursor-pointer"
              >
                {copiedKey === "whatsappMsg" ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    WhatsApp Invite Message Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-stone-600" />
                    Copy WhatsApp Invite Message
                  </>
                )}
              </button>
            </div>

            {/* Message Preview Box */}
            <div className="rounded-2xl bg-[#ECF8F1] border border-emerald-200/80 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                <span>Ready-to-paste WhatsApp message</span>
                <button
                  type="button"
                  onClick={() => copyText("publicLink", publicInviteUrl)}
                  className="underline hover:text-emerald-700 cursor-pointer"
                >
                  {copiedKey === "publicLink" ? "Link copied!" : "Copy link only"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-stone-800 leading-relaxed">
                {whatsappInviteText}
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={pngDownloadUrl}
                download={`${created.slug}-invite.png`}
                className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-800 shadow-2xs"
              >
                <Download className="h-4 w-4 text-emerald-700" />
                Download PNG Invite Card
              </a>

              <Link
                href={`/p/${created.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-800 shadow-2xs"
              >
                Open Guest Invite Page
                <ExternalLink className="h-4 w-4 text-stone-500" />
              </Link>
            </div>
          </section>

          {/* Generated PNG Card Preview */}
          <div className="lg:col-span-5 space-y-3">
            <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pngPreviewUrl}
                alt={`${childName}'s Birthday Invite Card`}
                className="w-full h-auto block"
              />
            </div>
            <p className="text-center text-xs text-stone-500">
              High-resolution 1080×1440 PNG stationery card — ideal for printing
              or posting alongside your link.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Form Column */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 space-y-6 rounded-3xl bg-white border border-stone-200/90 p-5 sm:p-8 shadow-xs"
      >
        {/* Section 1: Birthday Child & Theme */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-stone-900">
              1. Who’s celebrating?
            </h2>
            <span className="text-xs font-semibold text-stone-500">
              Takes ~45 seconds
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="childName"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Child’s First Name *
              </label>
              <input
                id="childName"
                type="text"
                required
                maxLength={50}
                placeholder="e.g. Leo"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="childAge"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Turning Age *
              </label>
              <select
                id="childAge"
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-base font-semibold text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {Array.from({ length: 14 }, (_, i) => i + 1).map((age) => (
                  <option key={age} value={age}>
                    Turning {age}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Theme Picker */}
          <div className="pt-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
              Choose an Illustrated Theme Pack *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {THEME_LIST.map((theme) => {
                const selected = !customInviteUrl && theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      setThemeId(theme.id);
                      setCustomInviteUrl("");
                    }}
                    className={`group text-left rounded-2xl p-2 sm:p-2.5 border-2 transition-all cursor-pointer ${
                      selected
                        ? "border-emerald-700 bg-emerald-50/50 shadow-xs"
                        : "border-stone-200 hover:border-stone-300 bg-white"
                    }`}
                  >
                    <div className="relative h-20 sm:h-24 w-full overflow-hidden rounded-xl border border-stone-200/80 bg-stone-50">
                      <Image
                        src={theme.artworkSrc}
                        alt={theme.name}
                        fill
                        sizes="180px"
                        className={`object-cover transition-transform duration-300 group-hover:scale-105 ${
                          theme.id === "football-cup" ||
                          theme.id === "fairy-woodland"
                            ? "object-bottom"
                            : "object-top"
                        }`}
                      />
                      <div className="absolute top-1.5 left-1.5">
                        <ThemeBadgeIcon themeId={theme.id} size="sm" />
                      </div>
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700 text-white shadow-xs">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                      {theme.name}
                    </p>
                    <p className="text-[11px] text-stone-500 line-clamp-2 mt-0.5">
                      {theme.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Custom Canva / Photo Invite Upload Option */}
            <div className="mt-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-stone-200 text-emerald-700">
                  <ImagePlus className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-stone-800">
                    {customInviteUrl
                      ? "Custom invite image uploaded!"
                      : "Already made an invite on Canva?"}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {customInviteUrl
                      ? "Your custom card will be shown to guests (tap a theme above to switch back)."
                      : "Upload your own JPG, PNG, or WebP card (up to 5 MB)."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {customInviteUrl && (
                  <button
                    type="button"
                    onClick={() => setCustomInviteUrl("")}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-bold text-rose-800 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-300 px-3.5 py-2 text-xs font-bold text-stone-800 shadow-2xs cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5 text-emerald-700" />
                  {uploadingImage
                    ? "Uploading…"
                    : customInviteUrl
                      ? "Replace Image"
                      : "Upload Image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCustomImageChange}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {uploadError && (
              <p className="mt-1.5 text-xs font-semibold text-rose-700">
                {uploadError}
              </p>
            )}
          </div>

          {/* Mobile Inline Live Card Preview (Right under theme picker!) */}
          <div className="lg:hidden pt-2">
            <div className="rounded-2xl bg-stone-50/90 border border-stone-200/90 p-3 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                  <Eye className="h-3.5 w-3.5 text-emerald-700" />
                  Live Card Preview
                </span>
                <button
                  type="button"
                  onClick={() => setShowMobilePreview((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 cursor-pointer"
                >
                  {showMobilePreview ? (
                    <>
                      Hide
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Show
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
              {showMobilePreview && (
                <InviteCardArtwork
                  childName={childName}
                  childAge={childAge}
                  themeId={themeId}
                  customInviteUrl={customInviteUrl}
                  partyDate={partyDate}
                  startTime={startTime}
                  endTime={endTime}
                  venueName={venueName}
                  venueAddress={venueAddress}
                  postcode={postcode}
                  organiserName={organiserName}
                  hostNote={hostNote}
                  compact
                />
              )}
            </div>
          </div>
        </div>

        <hr className="border-stone-200" />

        {/* Section 2: When & Where */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-stone-900">
            2. When & where?
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="min-w-0">
              <label
                htmlFor="partyDate"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Party Date *
              </label>
              <input
                id="partyDate"
                type="date"
                required
                value={partyDate}
                onChange={(e) => setPartyDate(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-3 text-base sm:text-sm font-medium text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            <div className="grid grid-cols-2 sm:contents gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="startTime"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Start Time *
                </label>
                <input
                  id="startTime"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-3 text-base sm:text-sm font-medium text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="endTime"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Finish Time
                </label>
                <input
                  id="endTime"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-stone-300 px-3 py-3 text-base sm:text-sm font-medium text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor="venueName"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Venue / Hall / Home *
              </label>
              <input
                id="venueName"
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Bourne Hall Garden Room"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="postcode"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Postcode *
              </label>
              <input
                id="postcode"
                type="text"
                required
                maxLength={12}
                placeholder="e.g. KT17 1UF"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base uppercase text-stone-900 placeholder:normal-case placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="organiserName"
              className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
            >
              Your Name (Organiser) *
            </label>
            <input
              id="organiserName"
              type="text"
              required
              maxLength={60}
              placeholder="e.g. Sarah (Leo’s mum)"
              value={organiserName}
              onChange={(e) => setOrganiserName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {/* Progressive Disclosure: Optional Extras Collapsed by Default for Effortless 30-Sec Setup */}
          <div className="rounded-2xl border border-stone-200/90 bg-stone-50/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalDetails((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-stone-100/70 transition-colors cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-stone-800">
                  Optional extras (host note, street address, RSVP-by date, backup email)
                </span>
                {filledOptionalCount > 0 && (
                  <span className="rounded-full bg-emerald-100 text-emerald-900 px-2 py-0.5 text-[11px] font-bold">
                    {filledOptionalCount} added
                  </span>
                )}
              </div>
              {showOptionalDetails ? (
                <ChevronUp className="h-4 w-4 text-stone-500 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone-500 shrink-0" />
              )}
            </button>

            {showOptionalDetails && (
              <div className="px-4 pb-4 pt-2 border-t border-stone-200/80 space-y-3.5 bg-white/70">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="hostNote"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                    >
                      Helpful Note for Parents
                    </label>
                    <textarea
                      id="hostNote"
                      rows={2}
                      maxLength={400}
                      placeholder="e.g. Drop-off or stay for a cuppa! Pizza & birthday cake provided. Parking free outside."
                      value={hostNote}
                      onChange={(e) => setHostNote(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="rsvpDeadline"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                    >
                      RSVP By Date
                    </label>
                    <input
                      id="rsvpDeadline"
                      type="date"
                      value={rsvpDeadline}
                      onChange={(e) => setRsvpDeadline(e.target.value)}
                      className="w-full min-w-0 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-base sm:text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="venueAddress"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                    >
                      Street / Town
                    </label>
                    <input
                      id="venueAddress"
                      type="text"
                      maxLength={140}
                      placeholder="e.g. Spring Street, Ewell"
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="organiserEmail"
                      className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                    >
                      Backup Email for Manage Link
                    </label>
                    <input
                      id="organiserEmail"
                      type="email"
                      maxLength={120}
                      placeholder="e.g. sarah@example.co.uk (kept private)"
                      value={organiserEmail}
                      onChange={(e) => setOrganiserEmail(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <hr className="border-stone-200" />

        {/* Section 3: Optional Gift Preference (Off by default — respectful UK school-gate tone) */}
        <div className="space-y-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900">
              3. Presents & gift ideas (Optional)
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
              Leave blank, pop a polite “No presents please” note on the invite,
              or share a few optional favourites (Under £10 / £15 / £20).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectGiftPreference("skip")}
              className={`rounded-2xl p-3 text-left border-2 transition-all cursor-pointer ${
                giftPreference === "skip"
                  ? "border-emerald-700 bg-emerald-50/60 shadow-2xs"
                  : "border-stone-200 hover:border-stone-300 bg-stone-50/50"
              }`}
            >
              <p className="text-xs sm:text-sm font-bold text-stone-900">
                Leave blank
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Don’t mention gifts on invite
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectGiftPreference("no-presents")}
              className={`rounded-2xl p-3 text-left border-2 transition-all cursor-pointer ${
                giftPreference === "no-presents"
                  ? "border-emerald-700 bg-emerald-50/60 shadow-2xs"
                  : "border-stone-200 hover:border-stone-300 bg-stone-50/50"
              }`}
            >
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-900">
                <Heart className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                “No presents please”
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Adds a warm note for parents
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectGiftPreference("ideas")}
              className={`rounded-2xl p-3 text-left border-2 transition-all cursor-pointer ${
                giftPreference === "ideas"
                  ? "border-emerald-700 bg-emerald-50/60 shadow-2xs"
                  : "border-stone-200 hover:border-stone-300 bg-stone-50/50"
              }`}
            >
              <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-stone-900">
                <Gift className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                Share gift ideas
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Pick a few helpful favourites
              </p>
            </button>
          </div>

          {giftPreference === "ideas" && (
            <div className="space-y-3.5 rounded-2xl bg-stone-50/80 border border-stone-200/90 p-4">
              <div className="flex flex-wrap gap-2">
                {(showAllInterests
                  ? CURATED_INTERESTS
                  : CURATED_INTERESTS.slice(0, 10)
                ).map((label) => {
                  const active = interests.includes(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleInterest(label)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-emerald-700 text-white border-emerald-700 shadow-2xs"
                          : "bg-white hover:bg-stone-100 text-stone-700 border-stone-200"
                      }`}
                    >
                      <InterestIcon
                        interest={label}
                        className={`h-3.5 w-3.5 ${active ? "text-amber-300" : "text-stone-500"}`}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
                {!showAllInterests && CURATED_INTERESTS.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setShowAllInterests(true)}
                    className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                  >
                    + {CURATED_INTERESTS.length - 10} more
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="customInterest"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
                >
                  Add Any Custom Favourites
                </label>
                <div className="flex gap-2">
                  <input
                    id="customInterest"
                    type="text"
                    maxLength={40}
                    placeholder="e.g. Sylvanian Families, Gymnastics"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomInterest();
                      }
                    }}
                    className="flex-1 min-w-0 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <button
                    type="button"
                    onClick={addCustomInterest}
                    className="inline-flex items-center gap-1 rounded-xl bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 text-sm font-bold shrink-0 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </button>
                </div>
              </div>

              {interests.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-semibold text-stone-500 mr-1">
                    Selected ({interests.length}):
                  </span>
                  {interests.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 text-amber-950 px-3 py-1 text-xs font-bold"
                    >
                      <InterestIcon
                        interest={tag}
                        className="h-3.5 w-3.5 text-amber-800"
                      />
                      {tag}
                      <button
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        aria-label={`Remove ${tag}`}
                        className="ml-0.5 hover:text-rose-700 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <BotProtectionFields
          honeypotValue={honeypot}
          onHoneypotChange={setHoneypot}
          onTurnstileToken={setTurnstileToken}
        />

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-extrabold px-6 py-4 text-base sm:text-lg shadow-md transition-all cursor-pointer"
        >
          <Sparkles className="h-5 w-5 text-amber-300" />
          {submitting
            ? "Creating Your Party Invite…"
            : "Create Free Invite & WhatsApp Link"}
        </button>

        <p className="text-[11px] text-center text-stone-500">
          For parents & guardians (18+). Party data auto-deletes 30 days after
          the party date.{" "}
          <Link href="/privacy" className="underline hover:text-stone-800">
            Privacy Notice
          </Link>{" "}
          •{" "}
          <Link href="/terms" className="underline hover:text-stone-800">
            Terms
          </Link>
        </p>
      </form>

      {/* Desktop Sticky Live Preview Column */}
      <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6 space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Live Invite Card Preview
          </span>
          <span className="text-xs text-stone-500">Updates as you type</span>
        </div>
        <InviteCardArtwork
          childName={childName}
          childAge={childAge}
          themeId={themeId}
          customInviteUrl={customInviteUrl}
          partyDate={partyDate}
          startTime={startTime}
          endTime={endTime}
          venueName={venueName}
          venueAddress={venueAddress}
          postcode={postcode}
          organiserName={organiserName}
          hostNote={hostNote}
          compact
        />
      </div>
    </div>
  );
}
