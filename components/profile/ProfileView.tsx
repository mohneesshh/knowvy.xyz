"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { entryParts, SECTIONS } from "@/lib/sections";
import { personaLabel, profileInitials, type Profile } from "@/lib/supabase";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="u-card p-6">
      <h2 className="u-label-sm mb-4 text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Empty({ label, onEdit }: { label: string; onEdit: () => void }) {
  return (
    <button type="button" onClick={onEdit} className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-brand">
      <Plus size={14} /> {label}
    </button>
  );
}

/** The signed-in member's profile as a page: identity on the left, details on the right. */
export function ProfileView({ profile, actions, onEdit }: { profile: Profile; actions: ReactNode; onEdit: () => void }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = profile.avatar_url && failedUrl !== profile.avatar_url ? profile.avatar_url : null;
  const facts = [
    ["City", profile.city],
    ["Studies at", profile.education[0]?.school],
    ["Works at", profile.experience[0]?.company],
  ].filter((f): f is [string, string] => Boolean(f[1]));
  const links = [
    ["LinkedIn", profile.linkedin_url],
    ["GitHub", profile.github_url],
    ["Website", profile.website_url],
  ].filter((l): l is [string, string] => Boolean(l[1]?.startsWith("https://")));

  return (
    <div className="grid items-start gap-5 md:grid-cols-[17rem_1fr]">
      <aside className="u-card flex flex-col items-center gap-3 p-6 text-center">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={profile.full_name} onError={() => setFailedUrl(photo)} className="size-28 rounded-3xl border border-border object-cover" />
        ) : (
          <div aria-hidden className="grid size-28 place-items-center rounded-3xl bg-brand-soft text-3xl font-bold text-brand">
            {profileInitials(profile.full_name, profile.username)}
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold">{profile.full_name || profile.username}</h1>
          <p className="font-mono text-xs text-muted-foreground">@{profile.username}</p>
        </div>
        {profile.headline && <p className="text-sm">{profile.headline}</p>}
        <div className="flex flex-wrap justify-center gap-1.5">
          {profile.personas.map((p) => (
            <span key={p} className="u-chip text-xs">{personaLabel(p)}</span>
          ))}
        </div>
        {facts.length > 0 && (
          <dl className="w-full space-y-2 border-t border-border pt-3 text-left text-sm">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs text-muted-foreground">{name}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {links.length > 0 && (
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-border pt-3 text-sm">
            {links.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
                {name} <ArrowUpRight size={12} />
              </a>
            ))}
          </div>
        )}
        {actions}
      </aside>

      <div className="space-y-5">
        <Card title="About">
          {profile.bio ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{profile.bio}</p> : <Empty label="Add a short description" onEdit={onEdit} />}
        </Card>
        <Card title="Skills">
          {profile.skills.length ? (
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <span key={skill} className="u-chip text-xs">{skill}</span>
              ))}
            </div>
          ) : (
            <Empty label="Add skills" onEdit={onEdit} />
          )}
        </Card>
        {SECTIONS.map((section) => (
          <Card key={section.key} title={section.title}>
            {profile[section.key].length ? (
              <ul className="space-y-4">
                {profile[section.key].map((entry, i) => {
                  const { title, subtitle, period, about, url } = entryParts(section.key, entry);
                  return (
                    <li key={i} className="border-l-2 border-brand pl-4">
                      <p className="font-semibold">
                        {url ? (
                          <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">{title} ↗</a>
                        ) : (
                          title
                        )}
                      </p>
                      {subtitle && <p className="text-sm">{subtitle}</p>}
                      {period && <p className="text-xs text-muted-foreground">{period}</p>}
                      {about && <p className="mt-1 text-sm text-muted-foreground">{about}</p>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty label={`Add ${section.title.toLowerCase()}`} onEdit={onEdit} />
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
