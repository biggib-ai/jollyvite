import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center bg-[#FFFDF9]">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-900 border border-amber-200 shadow-2xs">
        <Compass className="h-7 w-7" strokeWidth={2} />
      </span>
      <h1 className="mt-4 font-display text-3xl font-extrabold text-stone-900">
        Hmm, we couldn’t find that party link
      </h1>
      <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-md">
        Please double-check the WhatsApp link you were sent, or create a fresh
        birthday invite below.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-2xl border border-stone-300 bg-white hover:bg-stone-50 px-5 py-3 text-sm font-bold text-stone-800"
        >
          Go to Homepage
        </Link>
        <Link
          href="/create"
          className="rounded-2xl bg-emerald-700 hover:bg-emerald-800 px-5 py-3 text-sm font-bold text-white"
        >
          Create Free Invite
        </Link>
      </div>
    </div>
  );
}
