/* Shared pieces for the server-rendered pages. They reuse the built site's stylesheet and fonts.
   Tailwind scans this folder, so ordinary utility classes work here. */

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  /** Preferred address for canonical links, e.g. https://knowvy.xyz. Defaults to the address requested. */
  SITE_URL?: string;
}

export function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function https(value: string | null | undefined): string | null {
  return value && value.startsWith("https://") ? value : null;
}

export function siteUrl(env: Env, request: Request): string {
  return (env.SITE_URL || new URL(request.url).origin).replace(/\/+$/, "");
}

/** Reads through the public API as a visitor, so row level security decides what comes back. */
export async function api<T>(env: Env, path: string, body?: object): Promise<T> {
  const base = env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error("Supabase is not configured for this Worker");
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const response = await fetch(`${base}/rest/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Supabase ${response.status} for ${path.split("?")[0]}`);
  return response.json() as Promise<T>;
}

interface PageOptions {
  title: string;
  description: string;
  /** Path used in the canonical link. */
  path: string;
  body: string;
  status?: number;
  image?: string | null;
  type?: "website" | "article" | "profile";
  jsonLd?: object;
  noindex?: boolean;
  /** Optional API origin for a browser-side request. Otherwise connections are blocked. */
  connectOrigin?: string;
  /** Seconds a browser may reuse the page. */
  maxAge?: number;
}

const NAV = [
  ["Events", "/events"],
  ["Blog", "/blog"],
  ["Businesses", "/business"],
  ["My account", "/app/profile"],
] as const;

export async function page(env: Env, request: Request, options: PageOptions): Promise<Response> {
  const origin = new URL(request.url).origin;
  const site = siteUrl(env, request);

  // The home page names the current stylesheet and font classes.
  const home = await (await env.ASSETS.fetch(new Request(`${origin}/`))).text();
  const htmlClass = home.match(/<html[^>]*\sclass="([^"]*)"/)?.[1] ?? "";
  const styles = [...home.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)]
    .map((m) => m[0].match(/href="([^"]+)"/)?.[1])
    .filter(Boolean)
    .map((href) => `<link rel="stylesheet" href="${href}">`)
    .join("");

  const canonical = `${site}${options.path}`;
  const image = options.image || `${site}/icon.png`;
  const robots = options.noindex ? '<meta name="robots" content="noindex, nofollow">' : "";
  // "<" is escaped so text from the database can never close the script tag.
  const jsonLd = options.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(options.jsonLd).replaceAll("<", "\\u003c")}</script>`
    : "";

  const html = `<!doctype html>
<html lang="en" class="${htmlClass}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(options.title)}</title>
<meta name="description" content="${esc(options.description)}">
${robots}
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" href="/icon.png">
<meta property="og:site_name" content="Knowvy">
<meta property="og:type" content="${options.type ?? "website"}">
<meta property="og:title" content="${esc(options.title)}">
<meta property="og:description" content="${esc(options.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="${options.image ? "summary_large_image" : "summary"}">
<script src="/theme.js"></script>
${styles}
${jsonLd}
</head>
<body class="min-h-screen flex flex-col bg-background text-foreground">
<header class="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-5">
  <a href="/" class="u-display text-2xl">Knowvy</a>
  <nav class="flex flex-wrap items-center gap-1 text-sm font-medium text-muted-foreground">
    ${NAV.map(([name, href]) => `<a href="${href}" class="rounded-full px-3 py-2 hover:bg-surface-2 hover:text-foreground">${name}</a>`).join("")}
    <button type="button" data-theme-toggle aria-label="Switch colour theme" class="ml-1 grid size-9 cursor-pointer place-items-center rounded-full border border-border hover:text-foreground">◐</button>
  </nav>
</header>
<main class="mx-auto w-full max-w-5xl flex-1 px-6 pb-20 pt-6">
${options.body}
</main>
<footer class="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-3 border-t border-border px-6 py-6 text-xs text-muted-foreground">
  <span>Knowvy Technologies · Bhopal, India</span>
  <span class="flex gap-4"><a href="/privacy" class="hover:text-foreground">Privacy</a><a href="/terms" class="hover:text-foreground">Terms</a></span>
</footer>
</body>
</html>`;

  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy":
      "default-src 'none'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" +
      (options.connectOrigin ? `; connect-src ${options.connectOrigin}` : ""),
    "Cache-Control": options.maxAge ? `public, max-age=${options.maxAge}` : "no-store",
  };
  if (options.noindex) headers["X-Robots-Tag"] = "noindex, nofollow";
  return new Response(request.method === "HEAD" ? null : html, { status: options.status ?? 200, headers });
}

export function statusPage(env: Env, request: Request, status: 404 | 503, title: string, text: string) {
  return page(env, request, {
    status,
    title: `${title} | Knowvy`,
    description: text,
    path: new URL(request.url).pathname,
    noindex: true,
    body: `<div class="u-card mx-auto max-w-lg p-8 text-center">
      <h1 class="text-xl font-bold">${esc(title)}</h1>
      <p class="mt-3 text-sm text-muted-foreground">${esc(text)}</p>
      <a href="/" class="u-btn u-btn-primary mt-6">Go to the home page</a>
    </div>`,
  });
}

export const notFound = (env: Env, request: Request) =>
  statusPage(env, request, 404, "Page not found", "This link is wrong, private, or no longer available.");

export function chips(values: string[]): string {
  return `<div class="flex flex-wrap gap-2">${values.map((v) => `<span class="u-chip text-xs">${esc(v)}</span>`).join("")}</div>`;
}

export function linkButtons(links: [string, string | null | undefined][]): string {
  return links
    .filter(([, url]) => https(url))
    .map(([label, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow" class="u-btn u-btn-ghost h-9 px-4 text-xs">${label} ↗</a>`)
    .join("");
}

export function initials(name: string): string {
  const parts = (name || "K").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (parts[0] ?? "K").slice(0, 2).toUpperCase();
}

export function heading(title: string, lead: string): string {
  return `<h1 class="u-display u-d3">${esc(title)}</h1><p class="mb-8 mt-3 max-w-2xl text-sm text-muted-foreground">${esc(lead)}</p>`;
}
