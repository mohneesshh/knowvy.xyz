"use client";

import { useState } from "react";
import { ArrowLeft, Check, Copy, ExternalLink, Pencil } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { ProfileCardButton } from "@/components/profile/ProfileCardButton";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ProfileView } from "@/components/profile/ProfileView";
import { deleteAccount, supabase } from "@/lib/supabase";

export default function Page() {
  const { profile, setProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  const publicPath = profile.is_public && profile.username ? `/u/${profile.username}` : null;

  function edit() {
    setNotice("");
    setEditing(true);
    window.scrollTo({ top: 0 });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${publicPath}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy the link. Open your page and copy it from the address bar.");
    }
  }

  async function remove() {
    if (!window.confirm("Delete your account? Your profile, photo, and any business you alone run, are removed for good.")) {
      return;
    }
    const message = await deleteAccount("/");
    if (message) setError(message);
  }

  const actions = (
    <div className="flex w-full flex-col gap-2 border-t border-border pt-3">
      <button type="button" onClick={edit} className="u-btn u-btn-primary h-10 text-xs">
        <Pencil size={14} /> Edit profile
      </button>
      {publicPath ? (
        <>
          <button type="button" onClick={() => void copyLink()} className="u-btn u-btn-ghost h-10 text-xs">
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied link" : "Copy profile link"}
          </button>
          {/* Full anchor: this page is built on request, not by the app. */}
          <a href={publicPath} target="_blank" rel="noopener noreferrer" className="u-btn u-btn-ghost h-10 text-xs">
            <ExternalLink size={14} /> View public page
          </a>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Turn on “Public profile link” in Edit profile to share your page and download your card.
        </p>
      )}
      <ProfileCardButton profile={profile} />
    </div>
  );

  return (
    <div>
      {profile.suspended_at && (
        <p role="alert" className="u-card mb-6 p-5 text-sm">
          Your account is suspended, so changes cannot be saved. Contact us if you think this is a mistake.
        </p>
      )}
      {notice && <p role="status" className="mb-4 text-sm text-[var(--ok)]">{notice}</p>}

      {editing ? (
        <div className="mx-auto max-w-2xl">
          <button type="button" onClick={() => setEditing(false)} className="mb-4 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand">
            <ArrowLeft size={14} /> Back to profile
          </button>
          <h1 className="u-display u-d3 mb-8">Edit profile</h1>
          <AvatarUpload profile={profile} disabled={Boolean(profile.suspended_at)} onUpdated={setProfile} />
          <ProfileForm
            profile={profile}
            submitLabel="Save changes"
            showPublicSwitch
            onSaved={(saved) => {
              setProfile(saved);
              setEditing(false);
              setNotice("Saved.");
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      ) : (
        <ProfileView profile={profile} actions={actions} onEdit={edit} />
      )}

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
    </div>
  );
}
