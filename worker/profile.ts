/* /u/<username>: a member's opt-in public profile. Not indexed by search engines. */
import { entryParts, SECTIONS, type Entry, type SectionKey } from "../lib/sections";
import { api, chips, esc, https, initials, linkButtons, notFound, page, type Env } from "./html";

type PublicProfile = {
  username: string;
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
} & Record<SectionKey, Entry[]>;

const PERSONA_LABELS: Record<string, string> = {
  student: "Student",
  developer: "Developer",
  entrepreneur: "Entrepreneur",
  business_owner: "Business owner",
  other: "Other",
};

const card = (title: string, inner: string) =>
  `<section class="u-card p-6"><h2 class="u-label-sm mb-4 text-muted-foreground">${title}</h2>${inner}</section>`;

function entries(key: SectionKey, list: Entry[]): string {
  return `<ul class="space-y-4">${list
    .map((entry) => {
      const { title, subtitle, period, about, url } = entryParts(key, entry);
      return `<li class="border-l-2 border-brand pl-4">
        <p class="font-semibold">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow" class="hover:underline">${esc(title)} ↗</a>` : esc(title)}</p>
        ${subtitle ? `<p class="text-sm">${esc(subtitle)}</p>` : ""}
        ${period ? `<p class="text-xs text-muted-foreground">${esc(period)}</p>` : ""}
        ${about ? `<p class="mt-1 text-sm text-muted-foreground">${esc(about)}</p>` : ""}
      </li>`;
    })
    .join("")}</ul>`;
}

export async function profilePage(env: Env, request: Request, username: string): Promise<Response> {
  const [profile] = await api<PublicProfile[]>(env, "rpc/public_profile", { p_username: username });
  if (!profile) return notFound(env, request);

  const name = profile.full_name || `@${profile.username}`;
  const photo = https(profile.avatar_url);
  const roles = (profile.personas ?? []).map((p) => PERSONA_LABELS[p] ?? p);
  const links = linkButtons([
    ["LinkedIn", profile.linkedin_url],
    ["GitHub", profile.github_url],
    ["Website", profile.website_url],
  ]);
  const facts = [
    profile.city && ["City", profile.city],
    profile.education?.[0]?.school && ["Studies at", profile.education[0].school],
    profile.experience?.[0]?.company && ["Works at", profile.experience[0].company],
  ].filter((f): f is string[] => Boolean(f));

  const main = [
    profile.bio && card("About", `<p class="whitespace-pre-wrap text-sm leading-relaxed">${esc(profile.bio)}</p>`),
    profile.skills?.length && card("Skills", chips(profile.skills)),
    ...SECTIONS.map((s) => profile[s.key]?.length && card(s.title, entries(s.key, profile[s.key]))),
  ].filter(Boolean);

  return page(env, request, {
    title: `${name} (@${profile.username}) | Knowvy`,
    description: (profile.headline || profile.bio || `${name} on the Knowvy community.`).slice(0, 200),
    path: `/u/${profile.username}`,
    image: photo,
    type: "profile",
    noindex: true,
    body: `<div class="grid items-start gap-5 md:grid-cols-[17rem_1fr]">
      <aside class="u-card flex flex-col items-center gap-3 p-6 text-center">
        ${photo
          ? `<img src="${esc(photo)}" alt="${esc(name)}" class="size-28 rounded-3xl border border-border object-cover">`
          : `<div class="grid size-28 place-items-center rounded-3xl bg-brand-soft text-3xl font-bold text-brand">${esc(initials(name))}</div>`}
        <div>
          <h1 class="text-xl font-bold">${esc(name)}</h1>
          <p class="font-mono text-xs text-muted-foreground">@${esc(profile.username)}</p>
        </div>
        ${profile.headline ? `<p class="text-sm">${esc(profile.headline)}</p>` : ""}
        ${roles.length ? `<div class="flex justify-center">${chips(roles)}</div>` : ""}
        ${facts.length ? `<dl class="w-full space-y-2 border-t border-border pt-3 text-left text-sm">${facts.map(([k, v]) => `<div><dt class="text-xs text-muted-foreground">${k}</dt><dd class="font-medium">${esc(v)}</dd></div>`).join("")}</dl>` : ""}
        ${links ? `<div class="flex flex-wrap justify-center gap-2 border-t border-border pt-3">${links}</div>` : ""}
      </aside>
      <div class="space-y-5">
        ${main.join("") || card("About", `<p class="text-sm text-muted-foreground">Nothing here yet.</p>`)}
      </div>
    </div>`,
  });
}
