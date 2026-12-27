"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { deleteAccount } from "@/lib/supabase";

export default function Page() {
  const { profile, setProfile } = useAuth();
  const [adult, setAdult] = useState(profile.is_adult);
  const [error, setError] = useState("");

  async function leave() {
    if (!window.confirm("Accounts are for people 18 or older. This deletes the account you just created.")) return;
    const message = await deleteAccount("/login#under-18");
    if (message) setError(message);
  }

  // Age is asked first, so nothing else is collected from someone under 18.
  if (!adult) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="u-display u-d3 mb-8">Your account</h1>
        <p>First, how old are you?</p>
        <div className="flex flex-wrap gap-3">
          <button className="u-btn u-btn-primary" onClick={() => setAdult(true)}>
            I am 18 or older
          </button>
          <button className="u-btn u-btn-ghost" onClick={leave}>
            I am under 18
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="u-display u-d3 mb-8">Your account</h1>
      <p className="mb-6 text-muted-foreground">Tell the community about yourself. You can change this later.</p>
      <ProfileForm profile={profile} submitLabel="Finish" extra={{ is_adult: true }} onSaved={setProfile} />
    </div>
  );
}
