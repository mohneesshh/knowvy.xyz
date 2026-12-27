"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { deleteAccount, supabase } from "@/lib/supabase";

export default function Page() {
  const { profile, setProfile } = useAuth();
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm("Delete your account? Your profile, and any business you alone run, are removed for good.")) {
      return;
    }
    const message = await deleteAccount("/");
    if (message) setError(message);
  }

  return (
    <>
      {profile.suspended_at && (
        <p role="alert" className="u-card mb-6 p-5 text-sm">
          Your account is suspended, so changes cannot be saved. Contact us if you think this is a mistake.
        </p>
      )}
      <ProfileForm profile={profile} submitLabel="Save changes" onSaved={setProfile} />

      <div className="mt-14 space-y-4 border-t border-border pt-8">
        <div className="flex flex-wrap gap-3">
          <button className="u-btn u-btn-ghost" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
          <button className="u-btn u-btn-ghost text-[var(--danger)]" onClick={remove}>
            Delete my account
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      </div>
    </>
  );
}
