import { createClient, FunctionsHttpError } from "@supabase/supabase-js";
import type { Entry, SectionKey } from "./sections";

/* Browser client. Both values are public by design: Row Level Security in the
   database decides what each person can read or change. */
export const supabase = createClient(
  // The fallbacks keep the build working before Supabase is set up.
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "not-configured",
);

export interface Profile extends Record<SectionKey, Entry[]> {
  id: string;
  username: string | null;
  full_name: string;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  city: string | null;
  personas: string[];
  skills: string[];
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  is_adult: boolean;
  is_listed: boolean;
  is_public: boolean;
  suspended_at: string | null;
}

export interface Organisation {
  id: string;
  slug: string;
  name: string;
  kind: string;
  description: string | null;
  city: string | null;
  logo_url: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  status: "pending" | "approved" | "rejected" | "suspended";
  created_by: string | null;
}

export const ORG_KINDS = [
  ["business", "Business"],
  ["startup", "Startup"],
  ["community", "Community"],
  ["college", "College"],
  ["other", "Other"],
] as const;

/** Text to URL part: "Hello, World!" becomes "hello-world". */
export function slugify(text: string, max = 60): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, max)
    .replace(/^-+|-+$/g, "");
}

/** "editor", "admin" or null. Only decides what to show; the database enforces access. */
export async function staffRole(userId: string): Promise<"editor" | "admin" | null> {
  const { data } = await supabase.from("staff_roles").select("role").eq("user_id", userId).maybeSingle();
  return data?.role ?? null;
}

export const PERSONAS = [
  ["student", "Student"],
  ["developer", "Developer"],
  ["entrepreneur", "Entrepreneur"],
  ["business_owner", "Business owner"],
  ["other", "Other"],
] as const;

export function personaLabel(value: string): string {
  return PERSONAS.find(([id]) => id === value)?.[1] ?? value;
}

export function profileInitials(name: string, username?: string | null): string {
  const source = (name || username || "K").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

/** Validates a redirect target so `/login?next=…` only ever returns to a same-site path. */
export function safeNextPath(raw: string | null, fallback = "/app/profile"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.origin !== window.location.origin) return fallback;
    if (parsed.pathname === "/login") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/** Where the signed-in guard sends the browser after signing out. */
export const afterSignOut = { url: "/login" };

/** Deletes the caller's account and signs out. Returns an error message if it could not. */
export async function deleteAccount(redirectTo: string): Promise<string | null> {
  const { error } = await supabase.functions.invoke("delete-account");
  if (error) {
    const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
    return body?.error ?? "Could not delete the account. Please try again.";
  }
  afterSignOut.url = redirectTo;
  await supabase.auth.signOut({ scope: "local" });
  return null;
}
