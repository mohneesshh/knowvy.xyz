"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { PERSONAS, personaLabel, profileInitials, supabase } from "@/lib/supabase";

const PAGE_SIZE = 20;

interface MemberRow {
  id: string;
  username: string | null;
  full_name: string;
  avatar_url: string | null;
  headline: string | null;
  city: string | null;
  personas: string[];
  skills: string[];
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  is_public: boolean;
}

function escapeIlike(input: string): string {
  return input.replace(/[\\%_]/g, "\\$&");
}

function safeHttps(url: string | null): string | null {
  return url && url.startsWith("https://") ? url : null;
}

function MemberAvatar({ url, name, username }: { url: string | null; name: string; username: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const show = Boolean(url && url.startsWith("https://") && failedUrl !== url);
  return (
    <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-brand-soft text-sm font-bold text-brand">
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url!} alt={name || "Member photo"} className="size-full object-cover" onError={() => setFailedUrl(url)} />
      ) : (
        <span aria-hidden>{profileInitials(name, username)}</span>
      )}
    </div>
  );
}

export default function Page() {
  const { profile } = useAuth();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [skill, setSkill] = useState("");
  const [city, setCity] = useState("");
  const [page, setPage] = useState(0);

  const [members, setMembers] = useState<MemberRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      let query = supabase
        .from("profiles")
        .select(
          "id, username, full_name, avatar_url, headline, city, personas, skills, linkedin_url, github_url, website_url, is_public",
          { count: "exact" },
        )
        .eq("is_listed", true)
        .is("suspended_at", null)
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      const nameTrimmed = name.trim();
      if (nameTrimmed) query = query.ilike("full_name", `%${escapeIlike(nameTrimmed)}%`);
      if (role) query = query.contains("personas", [role]);
      const skillTrimmed = skill.trim().toLowerCase();
      if (skillTrimmed) query = query.contains("skills_search", [skillTrimmed]);
      const cityTrimmed = city.trim();
      if (cityTrimmed) query = query.ilike("city", `%${escapeIlike(cityTrimmed)}%`);

      const { data, count, error: queryError } = await query;
      if (!active) return;

      if (queryError) {
        setError("Could not load members. Please try again.");
        setMembers([]);
        setTotal(0);
      } else {
        setMembers((data as MemberRow[]) ?? []);
        setTotal(count ?? 0);
      }
      setLoading(false);
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [name, role, skill, city, page]);

  const hasFilters = Boolean(name.trim() || role || skill.trim() || city.trim());
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min(total, (page + 1) * PAGE_SIZE);

  function clearFilters() {
    setName("");
    setRole("");
    setSkill("");
    setCity("");
    setPage(0);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="u-display u-d3">Community members</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Visible only to signed-in Knowvy members. Email addresses are never shown.
        </p>
      </div>

      {!profile.is_listed && (
        <p className="u-card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <span className="text-muted-foreground">You are not listed in the users page yet.</span>
          <Link href="/app/profile" className="font-semibold text-brand underline">
            Update visibility in your profile
          </Link>
        </p>
      )}

      <div className="u-card grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Name
          <span className="relative block">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setPage(0);
              }}
              placeholder="Search name…"
              className="u-field py-2.5! pl-9! font-normal"
            />
          </span>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold">
          Role
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(0);
            }}
            className="u-field py-2.5! font-normal"
          >
            <option value="">All roles</option>
            {PERSONAS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold">
          Skill
          <input
            type="search"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(0);
            }}
            placeholder="e.g. React"
            className="u-field py-2.5! font-normal"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold">
          City
          <input
            type="search"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(0);
            }}
            placeholder="e.g. Bhopal"
            className="u-field py-2.5! font-normal"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {loading ? "Loading…" : total === 0 ? "No members found" : `Showing ${from}–${to} of ${total}`}
        </span>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="font-semibold text-foreground underline">
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      {!loading && !error && members.length === 0 && (
        <p className="u-card p-8 text-center text-sm text-muted-foreground">
          No listed members match these filters yet.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {members.map((member) => {
          const publicUrl = member.is_public && member.username ? `/u/${member.username}` : null;
          const links = [
            ["LinkedIn", safeHttps(member.linkedin_url)],
            ["GitHub", safeHttps(member.github_url)],
            ["Website", safeHttps(member.website_url)],
          ].filter((item): item is [string, string] => Boolean(item[1]));

          return (
            <article key={member.id} className="u-card flex flex-col gap-4 p-5">
              <div className="flex items-start gap-3.5">
                <MemberAvatar url={member.avatar_url} name={member.full_name} username={member.username} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-bold">{member.full_name || member.username || "Member"}</h2>
                  <p className="truncate text-xs text-muted-foreground">
                    {[member.username ? `@${member.username}` : null, member.city].filter(Boolean).join(" · ")}
                  </p>
                  {member.headline && <p className="mt-1.5 line-clamp-2 text-sm text-foreground/90">{member.headline}</p>}
                </div>
              </div>

              {member.personas.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {member.personas.map((p) => (
                    <span key={p} className="u-chip u-label-sm">
                      {personaLabel(p)}
                    </span>
                  ))}
                </div>
              )}

              {member.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {member.skills.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSkill(s);
                        setPage(0);
                      }}
                      className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-brand hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                  {member.skills.length > 6 && (
                    <span className="px-1 text-[11px] text-muted-foreground">+{member.skills.length - 6}</span>
                  )}
                </div>
              )}

              <div className="mt-auto border-t border-border pt-3 text-xs">
                {publicUrl ? (
                  // Full anchor so the Cloudflare Worker serves the live profile page.
                  <a href={publicUrl} className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    View public profile
                    <ArrowUpRight size={13} />
                  </a>
                ) : links.length > 0 ? (
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {links.map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground hover:underline"
                      >
                        {label}
                        <ArrowUpRight size={12} />
                      </a>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">No links shared</span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between border-t border-border pt-6">
          <button
            type="button"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="u-btn u-btn-ghost h-9 px-4 text-xs disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            Previous
          </button>
          <span className="text-xs text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="u-btn u-btn-ghost h-9 px-4 text-xs disabled:opacity-40"
          >
            Next
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
