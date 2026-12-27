"use client";

import { Plus, Trash2 } from "lucide-react";
import { SECTIONS, type Entry } from "@/lib/sections";

/** Add, edit and remove the entries of one profile list (experience, education, projects). */
export function SectionEditor({
  section,
  entries,
  onChange,
}: {
  section: (typeof SECTIONS)[number];
  entries: Entry[];
  onChange: (entries: Entry[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-semibold">{section.title}</legend>
      {entries.map((entry, i) => (
        <div key={i} className="grid gap-2 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2">
          {section.fields.map(([name, label]) => (
            <label key={name} className={`flex flex-col gap-1 text-xs font-semibold ${name === "about" ? "sm:col-span-2" : ""}`}>
              {label}
              <input
                className="u-field font-normal"
                type={name === "url" ? "url" : "text"}
                pattern={name === "url" ? "https://.*" : undefined}
                title={name === "url" ? "Must start with https://" : undefined}
                maxLength={name === "about" || name === "url" ? 200 : 80}
                value={entry[name] ?? ""}
                onChange={(e) => onChange(entries.map((x, j) => (j === i ? { ...x, [name]: e.target.value } : x)))}
              />
            </label>
          ))}
          <button
            type="button"
            onClick={() => onChange(entries.filter((_, j) => j !== i))}
            className="inline-flex cursor-pointer items-center gap-1 justify-self-start text-xs text-[var(--danger)] sm:col-span-2"
          >
            <Trash2 size={13} /> Remove
          </button>
        </div>
      ))}
      {entries.length < 10 && (
        <button type="button" onClick={() => onChange([...entries, {}])} className="u-btn u-btn-ghost h-9 px-4 text-xs">
          <Plus size={14} /> Add {section.title.toLowerCase()}
        </button>
      )}
    </fieldset>
  );
}

/** Drops empty rows and stray spaces before saving. */
export function cleanEntries(entries: Entry[]): Entry[] {
  return entries
    .map((entry) => Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)))
    .filter((entry) => Object.keys(entry).length);
}
