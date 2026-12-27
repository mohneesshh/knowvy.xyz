"use client";

import { useEffect, useState } from "react";
import { ORG_KINDS, supabase, type Organisation } from "@/lib/supabase";

type Row = Organisation & { applicant: { full_name: string; username: string | null } | null };
type Status = Organisation["status"];

const TABS: Status[] = ["pending", "approved", "rejected", "suspended"];
const ACTIONS: Record<Status, [Status, string][]> = {
  pending: [["approved", "Approve"], ["rejected", "Reject"]],
  approved: [["suspended", "Suspend"]],
  rejected: [["approved", "Approve"]],
  suspended: [["approved", "Restore"]],
};

export function Businesses() {
  const [status, setStatus] = useState<Status>("pending");
  const [rows, setRows] = useState<Row[]>();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    supabase
      .from("organisations")
      .select("*, applicant:profiles!organisations_created_by_fkey(full_name, username)")
      .eq("status", status)
      .order("created_at")
      .limit(100)
      .then(({ data, error: failed }) => {
        if (!active) return;
        setError(failed ? "Could not load the requests." : "");
        setRows((data as Row[]) ?? []);
      });
    return () => {
      active = false;
    };
  }, [status, version]);

  async function decide(org: Row, decision: Status) {
    const note = notes[org.id]?.trim() || null;
    if (decision === "rejected" && !note) return setError("Write a short reason before rejecting, so they know what to fix.");
    const { error: failed } = await supabase.rpc("review_organisation", { p_org: org.id, p_decision: decision, p_note: note });
    if (failed) return setError("That did not work. Please try again.");
    setError("");
    setVersion((v) => v + 1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button key={tab} type="button" onClick={() => setStatus(tab)} className={`u-chip cursor-pointer text-xs capitalize ${tab === status ? "!border-brand !text-brand" : ""}`}>
            {tab}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      {rows?.length === 0 && <p className="u-card p-6 text-sm text-muted-foreground">Nothing {status}.</p>}
      {rows?.map((org) => (
        <article key={org.id} className="u-card space-y-3 p-5">
          <div>
            <h2 className="font-bold">{org.name}</h2>
            <p className="text-xs text-muted-foreground">
              {[
                ORG_KINDS.find(([v]) => v === org.kind)?.[1],
                org.city,
                `requested by ${org.applicant?.full_name || "a deleted account"}${org.applicant?.username ? ` (@${org.applicant.username})` : ""}`,
              ].filter(Boolean).join(" · ")}
            </p>
          </div>
          {org.description && <p className="whitespace-pre-wrap text-sm">{org.description}</p>}
          <p className="flex flex-wrap gap-4 text-sm">
            {[org.website_url, org.linkedin_url, org.github_url].filter((u): u is string => Boolean(u?.startsWith("https://"))).map((url) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-brand underline">{url}</a>
            ))}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`Note to ${org.name}`}
              placeholder="Note to the applicant"
              value={notes[org.id] ?? ""}
              onChange={(e) => setNotes((all) => ({ ...all, [org.id]: e.target.value }))}
              className="u-field min-w-48 flex-1"
            />
            {ACTIONS[org.status].map(([decision, label]) => (
              <button key={decision} type="button" onClick={() => void decide(org, decision)} className={`u-btn h-10 px-5 text-xs ${decision === "approved" ? "u-btn-primary" : "u-btn-ghost"}`}>
                {label}
              </button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
