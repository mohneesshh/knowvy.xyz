"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { useAuth } from "@/components/auth/AuthProvider";
import { slugify, supabase } from "@/lib/supabase";
import { uploadImage } from "@/lib/upload";

interface Post {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  body_md: string;
  cover_url: string;
  meta_title: string;
  meta_description: string;
  tags: string;
  author_name: string;
  status: "draft" | "published";
}

type Row = Omit<Post, "tags"> & { id: string; tags: string[] };

const field = "flex flex-col gap-1.5 text-sm font-semibold";

export function Posts({ startWriting = false }: { startWriting?: boolean }) {
  const { profile } = useAuth();
  const blank: Post = {
    slug: "", title: "", excerpt: "", body_md: "", cover_url: "", meta_title: "",
    meta_description: "", tags: "", author_name: profile.full_name, status: "draft",
  };
  const [rows, setRows] = useState<Row[]>([]);
  const [post, setPost] = useState<Post | undefined>(startWriting ? blank : undefined);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    supabase
      .from("posts")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (active) setRows((data as Row[]) ?? []);
      });
    return () => {
      active = false;
    };
  }, [version]);

  function open(row?: Row) {
    setMessage("");
    setPreview(false);
    if (!row) return setPost(blank);
    setPost({
      ...row,
      excerpt: row.excerpt ?? "",
      cover_url: row.cover_url ?? "",
      meta_title: row.meta_title ?? "",
      meta_description: row.meta_description ?? "",
      tags: row.tags.join(", "),
    });
  }

  const set = (changes: Partial<Post>) => setPost((p) => ({ ...p!, ...changes }));
  const text = (name: keyof Post) => ({
    value: String(post?.[name] ?? ""),
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [name]: e.target.value }),
    className: "u-field font-normal",
  });

  async function save(status: Post["status"]) {
    if (!post) return;
    const slug = slugify(post.slug || post.title, 80);
    if (!post.title.trim() || !slug || !post.author_name.trim()) return setMessage("A title and an author are needed.");
    if (post.cover_url && !post.cover_url.startsWith("https://")) return setMessage("The cover link must start with https://");

    const row = {
      slug,
      title: post.title.trim(),
      excerpt: post.excerpt.trim() || null,
      body_md: post.body_md,
      cover_url: post.cover_url || null,
      meta_title: post.meta_title.trim() || null,
      meta_description: post.meta_description.trim() || null,
      tags: post.tags.split(",").map((t) => t.trim()).filter(Boolean),
      author_name: post.author_name.trim(),
      status,
    };
    const request = post.id ? supabase.from("posts").update(row).eq("id", post.id) : supabase.from("posts").insert(row);
    const { data, error } = await request.select("id").single();
    if (error) return setMessage(error.code === "23505" ? "Another post already uses this address." : "Could not save the post.");
    set({ id: data.id, slug, status });
    setMessage(status === "published" ? "Published." : "Saved as draft.");
    setVersion((v) => v + 1);
  }

  async function remove() {
    if (!post?.id || !window.confirm("Delete this post for good?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return setMessage("Could not delete the post.");
    setPost(undefined);
    setVersion((v) => v + 1);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>, use: "cover" | "body") {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMessage("Uploading…");
    try {
      const size = use === "cover" ? { width: 1200, height: 630 } : { width: 1200, height: 800, fit: "contain" as const };
      const url = await uploadImage("media", `${crypto.randomUUID()}`, file, { ...size, maxBytes: 1024 * 1024 });
      if (use === "cover") set({ cover_url: url });
      else setPost((p) => ({ ...p!, body_md: `${p!.body_md}\n\n![describe the picture](${url})\n` }));
      setMessage(use === "cover" ? "Cover added. Save to keep it." : "Picture added at the end of the text.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not upload the picture.");
    }
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => open()} className="u-btn u-btn-primary h-10 px-5 text-xs">Write a post</button>
        {rows.length === 0 && <p className="u-card p-6 text-sm text-muted-foreground">No posts yet.</p>}
        <ul className="u-card divide-y divide-border empty:hidden">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <span>
                <strong>{row.title}</strong> <span className="text-muted-foreground">· {row.status}</span>
              </span>
              <button type="button" onClick={() => open(row)} className="u-btn u-btn-ghost h-9 px-4 text-xs">Edit</button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setPost(undefined)} className="cursor-pointer text-sm font-semibold text-brand">← All posts</button>
      <label className={field}>Title<input {...text("title")} maxLength={150} /></label>
      <label className={field}>
        Page address: /blog/{slugify(post.slug || post.title, 80) || "…"}
        <input {...text("slug")} maxLength={80} placeholder="Leave empty to use the title" />
      </label>
      <label className={field}>Short summary (shown in the list and on Google)<textarea {...text("excerpt")} rows={2} maxLength={300} /></label>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">Text (Markdown: ## heading, **bold**, [link](https://…), - list)</span>
        <button type="button" onClick={() => setPreview((v) => !v)} className="u-btn u-btn-ghost h-9 px-4 text-xs">{preview ? "Write" : "Preview"}</button>
      </div>
      {preview ? (
        // micromark escapes raw HTML and unsafe links by default.
        <div className="u-card u-prose p-5" dangerouslySetInnerHTML={{ __html: micromark(post.body_md, { extensions: [gfm()], htmlExtensions: [gfmHtml()] }) }} />
      ) : (
        <textarea aria-label="Post text" {...text("body_md")} rows={16} />
      )}
      <label className={field}>Add a picture to the text<input type="file" accept="image/*" onChange={(e) => void upload(e, "body")} className="text-sm font-normal" /></label>

      <label className={field}>Cover picture<input type="file" accept="image/*" onChange={(e) => void upload(e, "cover")} className="text-sm font-normal" /></label>
      {post.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="Cover" className="aspect-[1200/630] w-full rounded-2xl object-cover" />
      )}
      <label className={field}>Tags (separate with commas)<input {...text("tags")} /></label>
      <label className={field}>Author<input {...text("author_name")} maxLength={100} /></label>
      <label className={field}>Title on Google (optional)<input {...text("meta_title")} maxLength={70} /></label>
      <label className={field}>Description on Google (optional)<textarea {...text("meta_description")} rows={2} maxLength={160} /></label>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void save("published")} className="u-btn u-btn-primary">
          {post.status === "published" ? "Update" : "Publish"}
        </button>
        <button type="button" onClick={() => void save("draft")} className="u-btn u-btn-ghost">
          {post.status === "published" ? "Unpublish" : "Save draft"}
        </button>
        {post.id && post.status === "published" && (
          <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="u-btn u-btn-ghost">View ↗</a>
        )}
        {post.id && <button type="button" onClick={() => void remove()} className="u-btn u-btn-ghost text-[var(--danger)]">Delete</button>}
      </div>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
