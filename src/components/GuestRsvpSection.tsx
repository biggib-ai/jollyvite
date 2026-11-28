"use client";

import React, { useState } from "react";
import { CalendarPlus, Check, CheckCircle2, Gift, Lock, Send } from "lucide-react";
import { RsvpStatusBadgeIcon } from "@/components/BrandIcons";
import { COMMON_ALLERGIES } from "@/lib/themes";
import { RsvpStatus, SiblingsCount } from "@/lib/types";

interface GuestRsvpSectionProps {
  slug: string;
  childHostName: string;
  rsvpDeadlineFormatted?: string;
  buttonClass: string;
}

export function GuestRsvpSection({
  slug,
  childHostName,
  rsvpDeadlineFormatted,
  buttonClass,
}: GuestRsvpSectionProps) {
  const [status, setStatus] = useState<RsvpStatus>("going");
  const [childName, setChildName] = useState("");
  const [parentName, setParentName] = useState("");
  const [siblingsCount, setSiblingsCount] = useState<SiblingsCount>(0);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [dietaryNote, setDietaryNote] = useState("");
  const [messageToHost, setMessageToHost] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedStatus, setSubmittedStatus] = useState<RsvpStatus | null>(
    null
  );

  function toggleAllergy(item: string) {
    setAllergies((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/parties/${encodeURIComponent(slug)}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          childName,
          parentName,
          status,
          siblingsCount: status === "going" ? siblingsCount : 0,
          allergies: status === "declined" ? [] : allergies,
          dietaryNote: status === "declined" ? "" : dietaryNote,
          messageToHost,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send RSVP. Please try again.");
        setSubmitting(false);
        return;
      }

      setSubmittedStatus(status);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedStatus) {
    return (
      <section
        id="rsvp"
        className="rounded-3xl bg-white border-2 border-emerald-300 p-6 sm:p-8 shadow-sm text-center space-y-4"
      >
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900">
          {submittedStatus === "going"
            ? `Hooray — ${childName} is on the list!`
            : submittedStatus === "maybe"
              ? `Thanks, ${parentName} — marked as Maybe!`
              : `Thanks for letting us know, ${parentName}`}
        </h2>
        <p className="text-sm sm:text-base text-stone-600 max-w-md mx-auto">
          {submittedStatus === "going"
            ? `${childHostName}’s organiser has received your RSVP${
                allergies.length > 0 || dietaryNote.trim()
                  ? " and dietary notes privately"
                  : ""
              }.`
            : "Your response has been sent privately to the party organiser."}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {submittedStatus !== "declined" && (
            <>
              <a
                href={`/api/parties/${encodeURIComponent(slug)}/calendar`}
                className="inline-flex items-center gap-2 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white px-5 py-3 text-sm font-bold shadow-xs"
              >
                <CalendarPlus className="h-4 w-4" />
                Add to Calendar
              </a>
              <a
                href="#gifts"
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-100 hover:bg-amber-200/80 text-amber-950 border border-amber-300 px-4 py-3 text-sm font-bold"
              >
                <Gift className="h-4 w-4 text-amber-800" />
                View Gift Ideas
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setSubmittedStatus(null);
              setChildName("");
              setMessageToHost("");
            }}
            className="rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-3 text-xs sm:text-sm font-bold text-stone-700 cursor-pointer"
          >
            RSVP for another child
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="rsvp"
      className="rounded-3xl bg-white border border-stone-200/90 p-5 sm:p-8 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-stone-900">
            RSVP to {childHostName}’s Party
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
            {rsvpDeadlineFormatted
              ? `Please reply by ${rsvpDeadlineFormatted}`
              : "Takes 10 seconds — no sign-up or app needed"}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-full px-3 py-1">
          <Lock className="h-3 w-3 shrink-0" />
          Private to organiser
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Status Selector */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
            Can you make it? *
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { value: "going", label: "Going!" },
                { value: "maybe", label: "Maybe" },
                { value: "declined", label: "Can’t make it" },
              ] as const
            ).map((opt) => {
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`rounded-2xl py-3 px-2 text-center border-2 transition-all cursor-pointer ${
                    active
                      ? "border-emerald-700 bg-emerald-50/70 text-stone-950 font-extrabold shadow-2xs"
                      : "border-stone-200 bg-stone-50/60 hover:bg-stone-100 text-stone-700 font-semibold"
                  }`}
                >
                  <RsvpStatusBadgeIcon status={opt.value} active={active} />
                  <span className="mt-1.5 block text-xs sm:text-sm">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Child & Parent Names */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="guestChildName"
              className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
            >
              Your Child’s Name *
            </label>
            <input
              id="guestChildName"
              type="text"
              required
              maxLength={60}
              placeholder="e.g. Maya"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="guestParentName"
              className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
            >
              Your Name (Parent / Carer) *
            </label>
            <input
              id="guestParentName"
              type="text"
              required
              maxLength={60}
              placeholder="e.g. Claire P."
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        {/* Siblings + Allergies (Shown unless Declined) */}
        {status !== "declined" && (
          <>
            {status === "going" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                  Any siblings coming along?
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { value: 0, label: "Just 1 child" },
                      { value: 1, label: "+1 sibling" },
                      { value: 2, label: "+2 or more" },
                    ] as const
                  ).map((sib) => {
                    const selected = siblingsCount === sib.value;
                    return (
                      <button
                        key={sib.value}
                        type="button"
                        onClick={() => setSiblingsCount(sib.value)}
                        className={`rounded-xl py-2.5 px-3 text-xs sm:text-sm border font-bold transition-all cursor-pointer ${
                          selected
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                        }`}
                      >
                        {sib.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5 rounded-2xl bg-stone-50 border border-stone-200/80 p-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                  Food Allergies or Dietary Needs
                </label>
                <span className="text-[11px] text-stone-500">
                  Hidden from other guests
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGIES.map((item) => {
                  const checked = allergies.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleAllergy(item)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                        checked
                          ? "bg-rose-700 text-white border-rose-700"
                          : "bg-white hover:bg-stone-100 text-stone-700 border-stone-300"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      {item}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                maxLength={250}
                placeholder="Extra allergy notes? (e.g. carries EpiPen, dairy-free cake)"
                value={dietaryNote}
                onChange={(e) => setDietaryNote(e.target.value)}
                className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="messageToHost"
            className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
          >
            Short Note for Organiser (Optional)
          </label>
          <input
            id="messageToHost"
            type="text"
            maxLength={250}
            placeholder={
              status === "declined"
                ? "e.g. So sorry to miss it — have the best birthday!"
                : `e.g. Can’t wait! Thanks so much for inviting us.`
            }
            value={messageToHost}
            onChange={(e) => setMessageToHost(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold px-6 py-4 text-base shadow-md transition-all cursor-pointer disabled:opacity-60 ${buttonClass}`}
        >
          <Send className="h-4 w-4" />
          {submitting ? "Sending RSVP…" : "Send RSVP"}
        </button>
      </form>
    </section>
  );
}
