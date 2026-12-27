"use client";

import { useEffect, useState, type FormEvent } from "react";
import { slugify, supabase } from "@/lib/supabase";

interface Row {
  id: string;
  slug: string;
  title: string;
  kind: string;
  organiser: string | null;
  official_url: string;
  mode: string | null;
  city: string | null;
  starts_at: string;
  ends_at: string | null;
  published: boolean;
}

const field = "flex flex-col gap-1.5 text-sm font-semibold";

/** Stored time to the value a datetime-local input expects, in the admin's own time zone. */
const local = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function Events() {
  const [rows, setRows] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Partial<Row>>();
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    supabase
      .from("events")
      .select("*")
      .order("starts_at", { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (active) setRows(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [version]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || null;
    const starts = new Date(text("starts_at")!);
    const ends = text("ends_at");
    if (ends && new Date(ends) < starts) return setMessage("The end is before the start.");

    const row = {
      title: text("title"),
      kind: text("kind"),
      organiser: text("organiser"),
      official_url: text("official_url"),
      mode: text("mode"),
      city: text("city"),
      starts_at: starts.toISOString(),
      ends_at: ends ? new Date(ends).toISOString() : null,
      published: data.has("published"),
    };
    const { error } = editing!.id
      ? await supabase.from("events").update(row).eq("id", editing!.id).select("id").single()
      : await supabase
          .from("events")
          .insert({ ...row, slug: `${slugify(row.title!, 70)}-${Date.now().toString(36).slice(-4)}`.replace(/^-/, "") });
    if (error) return setMessage("Could not save. Check the fields and try again.");
    setMessage("");
    setEditing(undefined);
    setVersion((v) => v + 1);
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this event?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    setMessage(error ? "Could not delete." : "");
    setEditing(undefined);
    setVersion((v) => v + 1);
  }

  if (!editing) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Events on your Luma calendar appear on /events by themselves. Add hackathons and events hosted elsewhere here.
        </p>
        <button type="button" onClick={() => setEditing({ kind: "hackathon", published: true })} className="u-btn u-btn-primary h-10 px-5 text-xs">
          Add an event
        </button>
        <ul className="u-card divide-y divide-border empty:hidden">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <span>
                <strong>{row.title}</strong>{" "}
                <span className="text-muted-foreground">· {new Date(row.starts_at).toLocaleDateString("en-IN")} · {row.published ? "shown" : "hidden"}</span>
              </span>
              <button type="button" onClick={() => setEditing(row)} className="u-btn u-btn-ghost h-9 px-4 text-xs">Edit</button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <button type="button" onClick={() => setEditing(undefined)} className="cursor-pointer text-sm font-semibold text-brand">← All events</button>
      <label className={field}>Title<input name="title" required maxLength={150} defaultValue={editing.title} className="u-field font-normal" /></label>
      <label className={field}>
        Type
        <select name="kind" defaultValue={editing.kind} className="u-field font-normal">
          <option value="hackathon">Hackathon</option>
          <option value="event">Event</option>
        </select>
      </label>
      <label className={field}>Organiser<input name="organiser" maxLength={100} defaultValue={editing.organiser ?? ""} className="u-field font-normal" /></label>
      <label className={field}>Official page<input name="official_url" type="url" pattern="https://.*" required placeholder="https://" defaultValue={editing.official_url} className="u-field font-normal" /></label>
      <label className={field}>Starts<input name="starts_at" type="datetime-local" required defaultValue={local(editing.starts_at)} className="u-field font-normal" /></label>
      <label className={field}>Ends (optional)<input name="ends_at" type="datetime-local" defaultValue={local(editing.ends_at)} className="u-field font-normal" /></label>
      <label className={field}>
        Where
        <select name="mode" defaultValue={editing.mode ?? "online"} className="u-field font-normal">
          <option value="online">Online</option>
          <option value="in_person">In person</option>
          <option value="hybrid">Hybrid</option>
        </select>
      </label>
      <label className={field}>City<input name="city" maxLength={80} defaultValue={editing.city ?? ""} className="u-field font-normal" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={editing.published} /> Show on the events page</label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="u-btn u-btn-primary">Save event</button>
        {editing.id && <button type="button" onClick={() => void remove(editing.id!)} className="u-btn u-btn-ghost text-[var(--danger)]">Delete</button>}
      </div>
      {message && <p role="alert" className="text-sm text-[var(--danger)]">{message}</p>}
    </form>
  );
}
