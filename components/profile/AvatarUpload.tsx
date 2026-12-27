"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Upload, Trash2 } from "lucide-react";
import { profileInitials, supabase, type Profile } from "@/lib/supabase";
import { removeAvatar, uploadAvatar } from "@/lib/upload";

export function AvatarUpload({
  profile,
  disabled,
  onUpdated,
}: {
  profile: Profile;
  disabled?: boolean;
  onUpdated: (profile: Profile) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok?: boolean }>();

  const showImage = Boolean(profile.avatar_url && failedUrl !== profile.avatar_url);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setMessage(undefined);
    try {
      const url = await uploadAvatar(profile.id, file);
      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_url: url })
        .eq("id", profile.id)
        .select()
        .single();
      if (error) {
        throw new Error(
          url.startsWith("http://")
            ? "Profile photo URLs must use https:// (use knowvy-dev instead of plain HTTP localhost)."
            : "Photo uploaded, but could not update your profile.",
        );
      }
      setFailedUrl(null);
      onUpdated(data);
      setMessage({ text: "Photo updated.", ok: true });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "Could not upload photo." });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setBusy(true);
    setMessage(undefined);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", profile.id)
        .select()
        .single();
      if (error) throw new Error("Could not remove your photo.");
      await removeAvatar(profile.id).catch(() => {
        // External Google photos have no file in Storage.
      });
      setFailedUrl(null);
      onUpdated(data);
      setMessage({ text: "Photo removed.", ok: true });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "Could not remove photo." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="u-card mb-8 flex flex-wrap items-center gap-5 p-5">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-brand-soft text-xl font-bold text-brand">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar_url!}
            alt={profile.full_name || "Profile photo"}
            className="size-full object-cover"
            onError={() => setFailedUrl(profile.avatar_url)}
          />
        ) : (
          <span aria-hidden>{profileInitials(profile.full_name, profile.username)}</span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy || disabled}
            onChange={(e) => void handleFile(e)}
            aria-label="Upload profile photo"
          />
          <button
            type="button"
            disabled={busy || disabled}
            onClick={() => inputRef.current?.click()}
            className="u-btn u-btn-ghost h-9 px-4 text-xs disabled:opacity-50"
          >
            <Upload size={14} />
            {busy ? "Working…" : profile.avatar_url ? "Change photo" : "Upload photo"}
          </button>
          {profile.avatar_url && (
            <button
              type="button"
              disabled={busy || disabled}
              onClick={() => void handleRemove()}
              className="u-btn u-btn-ghost h-9 px-4 text-xs text-[var(--danger)] disabled:opacity-50"
            >
              <Trash2 size={14} />
              Remove
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Square crop, resized to 400×400 WebP (or JPEG on Safari) in your browser before uploading.
        </p>
        {message && (
          <p role="status" className={`text-xs ${message.ok ? "text-[var(--ok)]" : "text-[var(--danger)]"}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
