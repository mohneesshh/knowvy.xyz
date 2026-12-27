import { createClient, FunctionsHttpError } from "@supabase/supabase-js";

/* Browser client. Both values are public by design: Row Level Security in the
   database decides what each person can read or change. */
export const supabase = createClient(
  // The fallbacks keep the build working before Supabase is set up.
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "not-configured",
);

export interface Profile {
  id: string;
  username: string | null;
  full_name: string;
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
  suspended_at: string | null;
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
