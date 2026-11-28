"use client";

import React, { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

interface BotProtectionFieldsProps {
  honeypotValue: string;
  onHoneypotChange: (val: string) => void;
  onTurnstileToken: (token: string) => void;
}

const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";

/**
 * Renders:
 * 1) Invisible honeypot input (`website`) to catch automated form-stuffing bots.
 * 2) Optional Cloudflare Turnstile widget — active ONLY when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set.
 */
export function BotProtectionFields({
  honeypotValue,
  onHoneypotChange,
  onTurnstileToken,
}: BotProtectionFieldsProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const callbackRef = useRef(onTurnstileToken);

  useEffect(() => {
    callbackRef.current = onTurnstileToken;
  }, [onTurnstileToken]);

  useEffect(() => {
    if (!siteKey) return;

    function mountWidget() {
      if (
        !containerRef.current ||
        !window.turnstile ||
        widgetIdRef.current !== null
      ) {
        return;
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: "light",
        callback: (token: string) => callbackRef.current(token),
        "expired-callback": () => callbackRef.current(""),
        "error-callback": () => callbackRef.current(""),
      });
    }

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(
        TURNSTILE_SCRIPT_ID
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget);
      return () => {
        script?.removeEventListener("load", mountWidget);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  return (
    <>
      {/* Hidden Honeypot Field — real users never see or focus this */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0 pointer-events-none"
      >
        <label htmlFor="jv_website_hp">Leave this field empty</label>
        <input
          id="jv_website_hp"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypotValue}
          onChange={(e) => onHoneypotChange(e.target.value)}
        />
      </div>

      {siteKey ? (
        <div className="pt-1 flex justify-center">
          <div ref={containerRef} />
        </div>
      ) : null}
    </>
  );
}
