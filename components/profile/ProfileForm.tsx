"use client";

import { useState, type FormEvent } from "react";
import { cleanEntries, SectionEditor } from "@/components/profile/SectionEditor";
import { SECTIONS } from "@/lib/sections";
import { PERSONAS, supabase, type Profile } from "@/lib/supabase";

const LINKS = [
  ["linkedin_url", "LinkedIn", "https://linkedin.com/in/you"],
  ["github_url", "GitHub", "https://github.com/you"],
  ["website_url", "Website", "https://your-site.com"],
] as const;

export function ProfileForm({
  profile,
  submitLabel,
  extra,
  showPublicSwitch = false,
  onSaved,
}: {
  profile: Profile;
  submitLabel: string;
  /** Saved along with the form, e.g. the age confirmation during onboarding. */
  extra?: Partial<Profile>;
  showPublicSwitch?: boolean;
  onSaved: (profile: Profile) => void;
}) {
  const [message, setMessage] = useState<{ text: string; ok?: boolean }>();
  const [saving, setSaving] = useState(false);
  const [isPublic, setIsPublic] = useState(profile.is_public);
  const [sections, setSections] = useState({
    experience: profile.experience,
    education: profile.education,
    projects: profile.projects,
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim() || null;
    const personas = form.getAll("personas") as string[];
    const skills = [...new Set((text("skills") ?? "").split(",").map((s) => s.trim()).filter(Boolean))];

    if (!personas.length) return setMessage({ text: "Pick at least one option under “I am a”." });
    if (skills.length > 20) return setMessage({ text: "List 20 skills at most." });

    setSaving(true);
    setMessage(undefined);
    const payload: Record<string, unknown> = {
      username: text("username"),
      full_name: text("full_name") ?? "",
      headline: text("headline"),
      city: text("city"),
      bio: text("bio"),
      personas,
      skills,
      linkedin_url: text("linkedin_url"),
      github_url: text("github_url"),
      website_url: text("website_url"),
      is_listed: form.has("is_listed"),
      // The profile page also edits the public link and the lists; onboarding stays short.
      ...(showPublicSwitch
        ? {
            is_public: isPublic,
            ...Object.fromEntries(SECTIONS.map((s) => [s.key, cleanEntries(sections[s.key])])),
          }
        : {}),
      ...extra,
    };

    const { data, error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("id", profile.id)
      .select()
      .single();
    setSaving(false);

    if (error) {
      return setMessage({
        text:
          error.code === "23505"
            ? "That username is taken."
            : "Could not save. Check the fields and try again.",
      });
    }
    setMessage({ text: "Saved.", ok: true });
    onSaved(data);
  }

  const label = "flex flex-col gap-1.5 text-sm font-semibold";

  return (
    <form onSubmit={save} className="space-y-5">
      <label className={label}>
        Username
        <input
          name="username"
          className="u-field font-normal"
          defaultValue={profile.username ?? ""}
          required
          pattern="[a-z0-9_]{3,30}"
          title="3 to 30 characters: lowercase letters, numbers or _"
          autoComplete="username"
        />
        {profile.username && (
          <span className="block text-xs font-normal text-muted-foreground">
            Changing your username breaks existing links and QR codes pointing to <code>/u/{profile.username}</code>.
          </span>
        )}
      </label>

      <label className={label}>
        Full name
        <input name="full_name" className="u-field font-normal" defaultValue={profile.full_name} required maxLength={100} />
      </label>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">I am a (pick one or more)</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {PERSONAS.map(([value, name]) => (
            <label key={value} className="inline-flex items-center gap-2">
              <input type="checkbox" name="personas" value={value} defaultChecked={profile.personas.includes(value)} />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={label}>
        Headline
        <input name="headline" className="u-field font-normal" defaultValue={profile.headline ?? ""} maxLength={120} placeholder="What you do, in one line" />
      </label>

      <label className={label}>
        City
        <input name="city" className="u-field font-normal" defaultValue={profile.city ?? ""} maxLength={80} />
      </label>

      <label className={label}>
        Skills (separate with commas)
        <input name="skills" className="u-field font-normal" defaultValue={profile.skills.join(", ")} placeholder="React, design, marketing" />
      </label>

      <label className={label}>
        About you
        <textarea name="bio" className="u-field font-normal" rows={4} maxLength={1000} defaultValue={profile.bio ?? ""} />
      </label>

      {showPublicSwitch &&
        SECTIONS.map((section) => (
          <SectionEditor
            key={section.key}
            section={section}
            entries={sections[section.key]}
            onChange={(entries) => setSections((all) => ({ ...all, [section.key]: entries }))}
          />
        ))}

      {LINKS.map(([name, title, placeholder]) => (
        <label key={name} className={label}>
          {title}
          <input
            name={name}
            type="url"
            pattern="https://.*"
            title="Must start with https://"
            placeholder={placeholder}
            className="u-field font-normal"
            defaultValue={profile[name] ?? ""}
          />
        </label>
      ))}

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="is_listed" defaultChecked={profile.is_listed || !profile.username} className="mt-1" />
          <span>
            <strong className="block font-semibold">List me in the users page</strong>
            <span className="text-muted-foreground">
              Signed-in members can see my profile and links. My email is never shown.
            </span>
          </span>
        </label>

        {showPublicSwitch && (
          <div className="flex items-start justify-between gap-4 border-t border-border pt-4 text-sm">
            <div>
              <strong className="block font-semibold">Public profile link</strong>
              <span className="text-muted-foreground">
                Off by default. Anyone with <code>/u/{profile.username || "username"}</code> can view your name, photo,
                headline, bio, city, roles, skills, experience, education, projects and links (never email). Not indexed by
                Google.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPublic}
              aria-label="Public profile link"
              onClick={() => setIsPublic((v) => !v)}
              className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                isPublic ? "border-brand bg-brand" : "border-border-strong bg-surface-2"
              }`}
            >
              <span
                className={`inline-block size-5 rounded-full bg-background shadow transition-transform ${
                  isPublic ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        )}
      </div>

      <button type="submit" disabled={saving} className="u-btn u-btn-primary disabled:opacity-60">
        {saving ? "Saving…" : submitLabel}
      </button>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-[var(--ok)]" : "text-[var(--danger)]"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
