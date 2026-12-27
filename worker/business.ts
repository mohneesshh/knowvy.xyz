/* /business and /business/<slug>: approved organisations only (row level security). */
import { api, esc, heading, https, initials, linkButtons, notFound, page, siteUrl, type Env } from "./html";

interface Org {
  slug: string;
  name: string;
  kind: string;
  description: string | null;
  city: string | null;
  logo_url: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
}

const KINDS: Record<string, string> = { business: "Business", startup: "Startup", community: "Community", college: "College", other: "Other" };
const COLUMNS = "slug,name,kind,description,city,logo_url,website_url,linkedin_url,github_url";

const logo = (org: Org, size: string) =>
  https(org.logo_url)
    ? `<img src="${esc(org.logo_url)}" alt="${esc(org.name)} logo" loading="lazy" class="${size} shrink-0 rounded-2xl border border-border bg-white object-contain">`
    : `<div class="${size} grid shrink-0 place-items-center rounded-2xl bg-brand-soft font-bold text-brand">${esc(initials(org.name))}</div>`;

const facts = (org: Org) => [KINDS[org.kind] ?? org.kind, org.city].filter(Boolean).join(" · ");

export async function businessIndex(env: Env, request: Request): Promise<Response> {
  const asked = new URL(request.url).searchParams.get("kind") ?? "";
  const kind = asked in KINDS ? asked : "";
  const orgs = await api<Org[]>(
    env,
    `organisations?select=${COLUMNS}&status=eq.approved&order=name.asc&limit=100${kind ? `&kind=eq.${kind}` : ""}`,
  );

  const filters = [["", "All"], ...Object.entries(KINDS)]
    .map(([value, label]) => `<a href="/business${value ? `?kind=${value}` : ""}" class="u-chip text-xs ${value === kind ? "!border-brand !text-brand" : ""}">${label}</a>`)
    .join("");

  return page(env, request, {
    title: "Businesses, startups and communities | Knowvy",
    description: "Businesses, startups, communities and colleges in the Knowvy network.",
    path: "/business",
    maxAge: 60,
    body: `${heading("Businesses", "Organisations builders can reach out to. Each one is checked by our team before it appears.")}
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3"><div class="flex flex-wrap gap-2">${filters}</div>
        <a href="/app/business" class="u-btn u-btn-primary h-10 px-5 text-xs">List your business</a></div>
      ${orgs.length
        ? `<ul class="grid gap-4 sm:grid-cols-2">${orgs
            .map((o) => `<li><a href="/business/${o.slug}" class="u-card flex h-full gap-4 p-5 hover:border-brand">
              ${logo(o, "size-14")}
              <span class="min-w-0"><strong class="block">${esc(o.name)}</strong>
              <span class="block text-xs text-muted-foreground">${esc(facts(o))}</span>
              ${o.description ? `<span class="mt-2 line-clamp-2 text-sm text-muted-foreground">${esc(o.description)}</span>` : ""}</span></a></li>`)
            .join("")}</ul>`
        : '<p class="u-card p-8 text-center text-sm text-muted-foreground">No listings here yet.</p>'}`,
  });
}

export async function businessPage(env: Env, request: Request, slug: string): Promise<Response> {
  const [org] = await api<Org[]>(env, `organisations?select=${COLUMNS}&status=eq.approved&slug=eq.${slug}`);
  if (!org) return notFound(env, request);
  const description = (org.description || `${org.name} on Knowvy.`).slice(0, 160);
  const links = linkButtons([["Website", org.website_url], ["LinkedIn", org.linkedin_url], ["GitHub", org.github_url]]);

  return page(env, request, {
    title: `${org.name} | Knowvy`,
    description,
    path: `/business/${org.slug}`,
    image: https(org.logo_url),
    maxAge: 60,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: org.name,
      description,
      url: https(org.website_url) ?? `${siteUrl(env, request)}/business/${org.slug}`,
      logo: https(org.logo_url) ?? undefined,
      sameAs: [org.linkedin_url, org.github_url].filter(https),
    },
    body: `<div class="mx-auto max-w-3xl">
      <p class="mb-4 text-sm"><a href="/business" class="text-brand hover:underline">← All businesses</a></p>
      <div class="u-card space-y-5 p-7">
        <div class="flex items-center gap-4">${logo(org, "size-20 text-xl")}
          <div><h1 class="text-2xl font-bold">${esc(org.name)}</h1><p class="text-sm text-muted-foreground">${esc(facts(org))}</p></div></div>
        ${org.description ? `<p class="whitespace-pre-wrap text-sm leading-relaxed">${esc(org.description)}</p>` : ""}
        ${links ? `<div class="flex flex-wrap gap-2 border-t border-border pt-4">${links}</div>` : ""}
      </div>
    </div>`,
  });
}
