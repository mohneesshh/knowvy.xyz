"use client";

import { useEffect, useState } from "react";
import { Businesses } from "@/components/admin/Businesses";
import { Events } from "@/components/admin/Events";
import { Members } from "@/components/admin/Members";
import { Posts } from "@/components/admin/Posts";
import { useAuth } from "@/components/auth/AuthProvider";
import { staffRole } from "@/lib/supabase";

const TABS = [
  { name: "Businesses", component: Businesses, adminOnly: true },
  { name: "Blog posts", component: Posts, adminOnly: true },
  { name: "Events", component: Events, adminOnly: false },
  { name: "Members", component: Members, adminOnly: true },
];

/* What is shown here is convenience only: the database refuses every action from non-staff. */
export default function Page() {
  const { profile } = useAuth();
  const [role, setRole] = useState<"editor" | "admin" | null>();
  const [tab, setTab] = useState<string>();
  // AuthProvider mounts this page only after it has loaded the signed-in profile.
  const [writePost] = useState(() => new URLSearchParams(window.location.search).get("write") === "post");

  useEffect(() => {
    staffRole(profile.id).then(setRole);
  }, [profile.id]);

  if (role === undefined) return <p className="text-muted-foreground">Loading…</p>;
  if (!role) return <p className="u-card p-6 text-sm">This page is for Knowvy staff.</p>;

  const tabs = TABS.filter((t) => role === "admin" || !t.adminOnly);
  const current = tabs.find((t) => tab ? t.name === tab : writePost && t.component === Posts) ?? tabs[0];

  return (
    <div className="space-y-6">
      <h1 className="u-display u-d3">Admin</h1>
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <button
            key={t.name}
            type="button"
            role="tab"
            aria-selected={t === current}
            onClick={() => setTab(t.name)}
            className={`u-btn h-10 px-5 text-xs ${t === current ? "u-btn-primary" : "u-btn-ghost"}`}
          >
            {t.name}
          </button>
        ))}
      </div>
      {current.component === Posts ? <Posts startWriting={writePost && !tab} /> : <current.component />}
    </div>
  );
}
