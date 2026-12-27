"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/lib/supabase";

type Row = { id: string; full_name: string; username: string | null; city: string | null; suspended_at: string | null };

export function Members() {
  const { profile } = useAuth();
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    let query = supabase.from("profiles").select("id, full_name, username, city, suspended_at").order("created_at", { ascending: false }).limit(50);
    if (name.trim()) query = query.ilike("full_name", `%${name.trim().replace(/[\\%_]/g, "\\$&")}%`);
    query.then(({ data }) => {
      if (active) setRows(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [name, version]);

  async function toggle(member: Row) {
    const suspend = !member.suspended_at;
    if (suspend && !window.confirm(`Suspend ${member.full_name || member.username}? Their businesses are not affected.`)) return;
    const { error: failed } = await supabase.rpc("set_member_suspended", { p_user: member.id, p_suspended: suspend });
    setError(failed ? "That did not work. Please try again." : "");
    setVersion((v) => v + 1);
  }

  return (
    <div className="space-y-4">
      <input type="search" aria-label="Search members" placeholder="Search by name…" value={name} onChange={(e) => setName(e.target.value)} className="u-field" />
      {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
      <ul className="u-card divide-y divide-border">
        {rows?.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span>
              <strong>{member.full_name || "Unnamed"}</strong>{" "}
              <span className="text-muted-foreground">
                {[member.username ? `@${member.username}` : "not finished signing up", member.city, member.suspended_at && "suspended"].filter(Boolean).join(" · ")}
              </span>
            </span>
            {member.id !== profile.id && (
              <button type="button" onClick={() => void toggle(member)} className="u-btn u-btn-ghost h-9 px-4 text-xs">
                {member.suspended_at ? "Restore" : "Suspend"}
              </button>
            )}
          </li>
        ))}
      </ul>
      {rows?.length === 50 && <p className="text-xs text-muted-foreground">Showing the newest 50. Search to find others.</p>}
    </div>
  );
}
