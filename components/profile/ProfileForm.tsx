"use client";

import { useState, type FormEvent } from "react";
import { supabase, type Profile } from "@/lib/supabase";

const PERSONAS = [
  ["student", "Student"],
  ["developer", "Developer"],
  ["entrepreneur", "Entrepreneur"],
  ["business_owner", "Business owner"],
  ["other", "Other"],
];

const LINKS = [
  ["linkedin_url", "LinkedIn", "https://linkedin.com/in/you"],
  ["github_url", "GitHub", "https://github.com/you"],
  ["website_url", "Website", "https://your-site.com"],
] as const;

export function ProfileForm({
  profile,
  submitLabel,
  extra,
  onSaved,
}: {
  profile: Profile;
  submitLabel: string;
  /** Saved along with the form, e.g. the age confirmation during onboarding. */
  extra?: Partial<Profile>;
  onSaved: (profile: Profile) => void;
}) {
  const [message, setMessage] = useState<{ text: string; ok?: boolean }>();
  const [saving, setSaving] = useState(false);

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
    const { data, error } = await supabase
      .from("profiles")
      .update({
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
        ...extra,
      })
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

  const label = "block space-y-1.5 text-sm font-semibold";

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

      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="is_listed" defaultChecked={profile.is_listed} className="mt-1" />
        <span>
          List me in the member directory, so signed-in members can see my profile and links. My email is never shown.
        </span>
      </label>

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
