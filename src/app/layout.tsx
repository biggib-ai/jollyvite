import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Jollyvite — Free Kids’ Party Invites & RSVPs for UK WhatsApp Groups",
  description:
    "Create a gorgeous children’s birthday invite in 45 seconds. Share one link in the school WhatsApp group to collect RSVPs, sibling headcounts, food allergies, and fuss-free gift ideas — no login needed.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${jakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFDF9] text-stone-900 selection:bg-amber-200/70">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
