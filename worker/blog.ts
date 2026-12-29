/* /blog and /blog/<slug>. Full HTML on every request, so a new post is live and indexable at once. */
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { api, esc, heading, https, notFound, page, siteUrl, type Env } from "./html";

interface Post {
  slug: string;
  title: string;
  excerpt: string | null;
  body_md: string;
  cover_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  tags: string[];
  author_name: string;
  published_at: string;
  updated_at: string;
}

/** Raw HTML and javascript: links in the text are neutralised by micromark's defaults. */
export function renderMarkdown(markdown: string): string {
  return micromark(markdown, { extensions: [gfm()], htmlExtensions: [gfmHtml()] });
}

const date = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));

export async function blogIndex(env: Env, request: Request): Promise<Response> {
  const tag = new URL(request.url).searchParams.get("tag")?.slice(0, 40) ?? "";
  const filter = tag ? `&tags=cs.${encodeURIComponent(`{"${tag.replace(/["\\]/g, "")}"}`)}` : "";
  const posts = await api<Post[]>(
    env,
    `posts?select=slug,title,excerpt,cover_url,tags,author_name,published_at&status=eq.published&order=published_at.desc&limit=100${filter}`,
  );

  const list = posts
    .map(
      (p) => `<article class="u-card overflow-hidden">
      ${https(p.cover_url) ? `<a href="/blog/${p.slug}"><img src="${esc(p.cover_url)}" alt="" loading="lazy" width="1200" height="630" class="aspect-[1200/630] w-full object-cover"></a>` : ""}
      <div class="space-y-2 p-5">
        <h2 class="text-lg font-bold leading-snug"><a href="/blog/${p.slug}" class="hover:underline">${esc(p.title)}</a></h2>
        <p class="text-xs text-muted-foreground">${date(p.published_at)} · ${esc(p.author_name)}</p>
        ${p.excerpt ? `<p class="text-sm text-muted-foreground">${esc(p.excerpt)}</p>` : ""}
      </div>
    </article>`,
    )
    .join("");

  return page(env, request, {
    title: tag ? `${tag} articles | Knowvy Blog` : "Blog | Knowvy",
    description: "Guides on hackathons, internships, careers and building things, from the Knowvy community.",
    path: tag ? `/blog?tag=${encodeURIComponent(tag)}` : "/blog",
    maxAge: 60,
    connectOrigin: new URL(env.SUPABASE_URL!).origin,
    body: `<div class="flex flex-wrap items-center justify-between gap-x-4">
        <div>${heading(tag ? `Blog: ${tag}` : "Blog", "Guides on hackathons, internships, careers and building things.")}</div>
        <div id="blog-actions" hidden class="mb-8">
          <a href="/app/admin?write=post" class="u-btn u-btn-primary">Write a post</a>
        </div>
      </div>
      <script defer src="/supabase.js"></script>
      <script defer src="/blog-admin.js" data-url="${esc(env.SUPABASE_URL)}" data-key="${esc(env.SUPABASE_PUBLISHABLE_KEY)}"></script>
      ${posts.length ? `<div class="grid gap-5 sm:grid-cols-2">${list}</div>` : `<p class="u-card p-8 text-center text-sm text-muted-foreground">No posts yet. Check back soon.</p>`}`,
  });
}

export async function blogPost(env: Env, request: Request, slug: string): Promise<Response> {
  const [post] = await api<Post[]>(env, `posts?select=*&status=eq.published&slug=eq.${slug}`);
  if (!post) return notFound(env, request);

  const body = renderMarkdown(post.body_md);
  const plain = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const description = post.meta_description || post.excerpt || plain.slice(0, 155);
  const site = siteUrl(env, request);
  const minutes = Math.max(1, Math.round(plain.split(" ").length / 220));
  const cover = https(post.cover_url);

  return page(env, request, {
    title: post.meta_title || `${post.title} | Knowvy`,
    description,
    path: `/blog/${post.slug}`,
    image: cover,
    type: "article",
    maxAge: 60,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description,
      image: cover ?? undefined,
      datePublished: post.published_at,
      dateModified: post.updated_at,
      author: { "@type": "Person", name: post.author_name },
      publisher: { "@type": "Organization", name: "Knowvy Technologies", logo: `${site}/icon.png` },
      mainEntityOfPage: `${site}/blog/${post.slug}`,
    },
    body: `<article class="mx-auto max-w-3xl">
      <p class="mb-4 text-sm"><a href="/blog" class="text-brand hover:underline">← All posts</a></p>
      <h1 class="text-3xl font-bold leading-tight md:text-4xl">${esc(post.title)}</h1>
      <p class="mt-3 text-sm text-muted-foreground">${esc(post.author_name)} · <time datetime="${post.published_at}">${date(post.published_at)}</time> · ${minutes} min read</p>
      ${cover ? `<img src="${esc(cover)}" alt="" width="1200" height="630" class="mt-6 aspect-[1200/630] w-full rounded-2xl object-cover">` : ""}
      <div class="u-prose mt-8">${body}</div>
      ${post.tags.length
        ? `<div class="mt-10 flex flex-wrap gap-2 border-t border-border pt-5">${post.tags.map((t) => `<a href="/blog?tag=${encodeURIComponent(t)}" class="u-chip text-xs">${esc(t)}</a>`).join("")}</div>`
        : ""}
    </article>`,
  });
}
