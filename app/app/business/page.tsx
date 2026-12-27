"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ORG_KINDS, slugify, supabase, type Organisation } from "@/lib/supabase";
import { uploadImage } from "@/lib/upload";

type Review = { org_id: string; decision: string; note: string | null };

const STATUS_TEXT: Record<Organisation["status"], string> = {
  pending: "Waiting for admin approval",
  approved: "Approved and public",
  rejected: "Not approved",
  suspended: "Suspended",
};

const field = "flex flex-col gap-1.5 text-sm font-semibold";

function OrgFields({ org, naming }: { org?: Organisation; naming: boolean }) {
  return (
    <>
      {naming && (
        <>
          <label className={field}>
            Name
            <input name="name" required minLength={2} maxLength={100} defaultValue={org?.name} className="u-field font-normal" />
          </label>
          <label className={field}>
            Type
            <select name="kind" defaultValue={org?.kind ?? "business"} className="u-field font-normal">
              {ORG_KINDS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className={field}>
        What you do
        <textarea name="description" rows={4} maxLength={2000} required defaultValue={org?.description ?? ""} className="u-field font-normal" />
      </label>
      <label className={field}>
        City
        <input name="city" maxLength={80} defaultValue={org?.city ?? ""} className="u-field font-normal" />
      </label>
      {(["website_url", "linkedin_url", "github_url"] as const).map((name) => (
        <label key={name} className={field}>
          {{ website_url: "Website", linkedin_url: "LinkedIn", github_url: "GitHub" }[name]}
          <input name={name} type="url" pattern="https://.*" title="Must start with https://" placeholder="https://" defaultValue={org?.[name] ?? ""} className="u-field font-normal" />
        </label>
      ))}
    </>
  );
}

function values(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim() || null;
  return {
    name: text("name"),
    kind: text("kind"),
    details: {
      description: text("description"),
      city: text("city"),
      website_url: text("website_url"),
      linkedin_url: text("linkedin_url"),
      github_url: text("github_url"),
    },
  };
}

function problem(error: { code?: string; message: string }) {
  if (error.message.includes("one_pending_org_per_person")) return "You already have a request waiting for approval.";
  if (error.code === "23505") return "A business with this name is already listed. Change the name slightly.";
  return "Could not save. Check the fields and try again.";
}

function OrgCard({ org, note, onChanged }: { org: Organisation; note?: string | null; onChanged: () => void }) {
  const [message, setMessage] = useState("");
  const rejected = org.status === "rejected";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const { name, kind, details } = values(event.currentTarget);
    const { error } = await supabase.from("organisations").update(details).eq("id", org.id).select("id").single();
    if (error) return setMessage(problem(error));
    if (rejected) {
      const { error: resubmit } = await supabase.rpc("resubmit_organisation", { p_org: org.id, p_name: name, p_kind: kind });
      if (resubmit) return setMessage(problem(resubmit));
    }
    setMessage(rejected ? "Sent for approval again." : "Saved.");
    onChanged();
  }

  async function logo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMessage("Uploading…");
    try {
      const url = await uploadImage("logos", `${org.id}/logo`, file, { width: 400, height: 400, fit: "contain" });
      const { error } = await supabase.from("organisations").update({ logo_url: url }).eq("id", org.id).select("id").single();
      if (error) throw new Error("Logo uploaded, but it could not be saved.");
      setMessage("Logo updated.");
      onChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not upload the logo.");
    }
  }

  return (
    <article className="u-card space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-4">
        {org.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={org.logo_url} alt="" className="size-14 rounded-xl border border-border bg-white object-contain" />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold">{org.name}</h2>
          <p className="text-sm text-muted-foreground">{STATUS_TEXT[org.status]}</p>
        </div>
        {org.status === "approved" && (
          <a href={`/business/${org.slug}`} target="_blank" rel="noopener noreferrer" className="u-btn u-btn-ghost h-9 px-4 text-xs">
            View page ↗
          </a>
        )}
      </div>
      {note && org.status !== "approved" && <p className="rounded-xl bg-surface-2 p-3 text-sm">Note from the admin: {note}</p>}
      <details open={rejected}>
        <summary className="cursor-pointer text-sm font-semibold text-brand">{rejected ? "Fix and send again" : "Edit details"}</summary>
        <form onSubmit={save} className="mt-4 space-y-4">
          <label className={field}>
            Logo
            <input type="file" accept="image/*" onChange={(e) => void logo(e)} className="text-sm font-normal" />
          </label>
          <OrgFields org={org} naming={rejected} />
          <button type="submit" className="u-btn u-btn-primary h-10 px-5 text-xs">{rejected ? "Send again" : "Save changes"}</button>
        </form>
      </details>
      {message && <p role="status" className="text-sm">{message}</p>}
    </article>
  );
}

export default function Page() {
  const { profile } = useAuth();
  const [orgs, setOrgs] = useState<Organisation[]>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.from("org_members").select("organisations(*)").eq("user_id", profile.id);
      const mine = (data ?? []).flatMap((row) => row.organisations as unknown as Organisation[] | Organisation);
      const { data: history } = await supabase
        .from("org_reviews")
        .select("org_id, decision, note")
        .in("org_id", mine.map((o) => o.id))
        .order("id", { ascending: false });
      if (!active) return;
      setOrgs(mine);
      setReviews(history ?? []);
    })();
    return () => {
      active = false;
    };
  }, [profile.id, version]);

  const pending = orgs?.some((o) => o.status === "pending");

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, kind, details } = values(form);
    const slug = slugify(name ?? "", 50);
    if (slug.length < 3) return setMessage("Use a name with at least 3 letters or numbers.");
    setMessage("");
    const { error } = await supabase.from("organisations").insert({ slug, name, kind, ...details });
    if (error) return setMessage(problem(error));
    form.reset();
    setMessage("Sent. An admin will review it.");
    reload();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="u-display u-d3">My business</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          List a business, startup, community or college. An admin checks each request; once approved, its page is public.
        </p>
      </div>

      {!orgs && <p className="text-muted-foreground">Loading…</p>}
      {orgs?.map((org) => (
        <OrgCard key={org.id} org={org} note={reviews.find((r) => r.org_id === org.id)?.note} onChanged={reload} />
      ))}

      {orgs && !pending && (
        <form onSubmit={register} className="u-card space-y-4 p-6">
          <h2 className="text-lg font-bold">{orgs.length ? "List another" : "Request a listing"}</h2>
          <OrgFields naming />
          <button type="submit" className="u-btn u-btn-primary">Send for approval</button>
          <p className="text-xs text-muted-foreground">You can add a logo after sending the request.</p>
        </form>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
