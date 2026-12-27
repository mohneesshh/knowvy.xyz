"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { afterSignOut, supabase, type Profile } from "@/lib/supabase";

const AuthContext = createContext<{ profile: Profile; setProfile: (p: Profile) => void } | null>(null);

/** The signed-in person's profile. Only usable under /app. */
export function useAuth() {
  return useContext(AuthContext)!;
}

/**
 * Sends signed-out people to /login and unfinished accounts to onboarding.
 * This is for convenience only: the database rules are what protect the data.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hadSession = useRef(false);
  const [userId, setUserId] = useState<string | null>(); // undefined = still checking
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) hadSession.current = true;
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
      .then(({ data, error }) => {
        setProfile(data);
        setFailed(!!error);
      });
  }, [userId]);

  const ready = !!profile && profile.id === userId;
  const onboarded = ready && profile.is_adult && !!profile.username;
  const onOnboarding = pathname === "/app/onboarding";

  useEffect(() => {
    // A full page load: it drops everything held in memory, and #fragments work with CSS :target.
    if (userId === null) {
      if (hadSession.current) {
        window.location.replace(afterSignOut.url);
      } else {
        const dest = `${window.location.pathname}${window.location.search}`;
        window.location.replace(
          dest && dest !== "/app/onboarding" ? `/login?next=${encodeURIComponent(dest)}` : "/login",
        );
      }
    } else if (ready && !onboarded && !onOnboarding) {
      router.replace("/app/onboarding");
    } else if (onboarded && onOnboarding) {
      router.replace("/app/profile");
    }
  }, [userId, ready, onboarded, onOnboarding, router]);

  if (userId && failed) {
    return (
      <div className="space-y-4">
        <p>Could not load your profile. Reload the page, or sign out and in again.</p>
        <button className="u-btn u-btn-ghost" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </div>
    );
  }
  // Render only when the page matches the account's state, so nothing flashes before a redirect.
  if (!ready || onboarded === onOnboarding) return <p className="text-muted-foreground">Loading…</p>;

  return <AuthContext value={{ profile, setProfile }}>{children}</AuthContext>;
}
