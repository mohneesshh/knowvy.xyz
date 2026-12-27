"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { safeNextPath, supabase } from "@/lib/supabase";

declare const google: {
  accounts: {
    id: {
      initialize(options: object): void;
      renderButton(parent: HTMLElement, options: object): void;
      prompt(): void;
      cancel(): void;
    };
  };
};

/** "Continue with Google" button plus One Tap. Sign up and log in are the same action. */
export function GoogleSignIn() {
  const router = useRouter();
  const button = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace(next);
    });
    return () => {
      data.subscription.unsubscribe();
      if (typeof google !== "undefined") google.accounts.id.cancel();
    };
  }, [router]);

  async function start() {
    const { data } = await supabase.auth.getSession();
    if (data.session || !button.current) return;

    // Google gets the hash, Supabase gets the original, so a stolen token cannot be replayed.
    const nonce = crypto.randomUUID();
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
    const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

    google.accounts.id.initialize({
      client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
      nonce: hashed,
      use_fedcm_for_prompt: true,
      callback: async ({ credential }: { credential: string }) => {
        const { error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: credential,
          nonce,
        });
        if (error) setError("Sign-in failed. Please try again.");
      },
    });
    google.accounts.id.renderButton(button.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      width: 280,
    });
    google.accounts.id.prompt();
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        onReady={() => void start()}
        onError={() => setError("Google sign-in could not load. Check your connection or ad blocker.")}
      />
      <div ref={button} className="min-h-11" />
      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}
    </>
  );
}
