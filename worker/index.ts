/* Cloudflare Worker for the pages built on request (see `run_worker_first` in wrangler.jsonc).
   Everything else is served straight from the static files without running this. */
import { blogIndex, blogPost } from "./blog";
import { businessIndex, businessPage } from "./business";
import { eventsPage } from "./events";
import { api, esc, notFound, siteUrl, statusPage, type Env } from "./html";
import { profilePage } from "./profile";

const SLUG = "([a-z0-9]+(?:-[a-z0-9]+)*)";
type Handler = (env: Env, request: Request, param: string) => Promise<Response>;

const ROUTES: [RegExp, Handler][] = [
  [/^\/u\/([a-zA-Z0-9_]{3,30})$/, profilePage],
  [/^\/blog$/, blogIndex],
  [new RegExp(`^/blog/${SLUG}$`), blogPost],
  [/^\/events$/, eventsPage],
  [/^\/business$/, businessIndex],
  [new RegExp(`^/business/${SLUG}$`), businessPage],
  [/^\/sitemap\.xml$/, sitemap],
  [/^\/robots\.txt$/, robots],
];

async function sitemap(env: Env, request: Request): Promise<Response> {
  const site = siteUrl(env, request);
  const [posts, orgs] = await Promise.all([
    api<{ slug: string; updated_at: string }[]>(env, "posts?select=slug,updated_at&status=eq.published&order=published_at.desc&limit=100"),
    api<{ slug: string; updated_at: string }[]>(env, "organisations?select=slug,updated_at&status=eq.approved&limit=100"),
  ]);
  const urls = [
    ...["/", "/events", "/blog", "/business", "/card-maker"].map((path) => ({ path, at: "" })),
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, at: p.updated_at })),
    ...orgs.map((o) => ({ path: `/business/${o.slug}`, at: o.updated_at })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${esc(site + u.path)}</loc>${u.at ? `<lastmod>${u.at.slice(0, 10)}</lastmod>` : ""}</url>`).join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

async function robots(env: Env, request: Request): Promise<Response> {
  return new Response(`User-agent: *\nDisallow: /app/\nAllow: /\n\nSitemap: ${siteUrl(env, request)}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname.replace(/(.)\/+$/, "$1");
    const route = ROUTES.find(([pattern]) => pattern.test(path));
    if (!route) return /^\/(u|blog|business|events)\//.test(path) ? notFound(env, request) : env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    try {
      return await route[1](env, request, path.match(route[0])![1] ?? "");
    } catch (error) {
      console.error(path, error);
      return statusPage(env, request, 503, "Temporarily unavailable", "This page could not load. Please try again in a moment.");
    }
  },
};

export default worker;
