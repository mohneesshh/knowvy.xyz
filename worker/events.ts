/* /events: the Knowvy Luma calendar plus events and hackathons added in the admin area. */
import { api, esc, heading, https, page, type Env } from "./html";

const CALENDAR_URL = "https://luma.com/knowvy";
const FEED_URL = "https://api.lu.ma/ics/get?entity=calendar&id=cal-n2K2hERMa5pfLHU";
const ZONE = "Asia/Kolkata";

export interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  url: string;
  place: string;
  host: string;
  kind: "event" | "hackathon";
}

function icsDate(value: string): { at: Date; allDay: boolean } {
  const [, y, mo, d, h = "00", mi = "00", s = "00"] = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/) ?? [];
  return { at: new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)), allDay: !value.includes("T") };
}

export function parseIcs(text: string): CalendarEvent[] {
  const unescape = (v = "") => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
  // Long lines are folded onto following lines that start with a space.
  const blocks = text.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1);
  return blocks.flatMap((block) => {
    const fields: Record<string, string> = {};
    for (const line of block.split("END:VEVENT")[0].split(/\r?\n/)) {
      const at = line.indexOf(":");
      if (at > 0) fields[line.slice(0, at).split(";")[0]] = line.slice(at + 1);
    }
    if (!fields.DTSTART || !fields.SUMMARY) return [];
    const start = icsDate(fields.DTSTART);
    const description = unescape(fields.DESCRIPTION);
    const location = unescape(fields.LOCATION);
    return [{
      title: unescape(fields.SUMMARY),
      start: start.at,
      end: fields.DTEND ? icsDate(fields.DTEND).at : start.at,
      allDay: start.allDay,
      url: description.match(/https:\/\/(?:luma\.com|lu\.ma)\/[\w-]+/)?.[0] ?? CALENDAR_URL,
      place: location.startsWith("http") ? "Online" : location.split("\n")[0],
      host: "Knowvy",
      kind: /hackathon/i.test(fields.SUMMARY) ? "hackathon" as const : "event" as const,
    }];
  });
}

async function lumaEvents(): Promise<CalendarEvent[] | null> {
  try {
    // Cloudflare keeps the feed for an hour; other runtimes ignore `cf`.
    const response = await fetch(FEED_URL, { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit);
    return response.ok ? parseIcs(await response.text()) : null;
  } catch {
    return null;
  }
}

interface EventRow {
  title: string;
  kind: "event" | "hackathon";
  organiser: string | null;
  official_url: string;
  mode: string | null;
  city: string | null;
  starts_at: string;
  ends_at: string | null;
}

async function listedEvents(env: Env): Promise<CalendarEvent[]> {
  const rows = await api<EventRow[]>(
    env,
    "events?select=title,kind,organiser,official_url,mode,city,starts_at,ends_at&published=eq.true&order=starts_at.desc&limit=100",
  );
  return rows.flatMap((r) =>
    https(r.official_url)
      ? [{
          title: r.title,
          start: new Date(r.starts_at),
          end: new Date(r.ends_at ?? r.starts_at),
          allDay: false,
          url: r.official_url,
          place: r.city || (r.mode === "online" ? "Online" : ""),
          host: r.organiser || "",
          kind: r.kind,
        }]
      : [],
  );
}

/** "2026-12-27" in India, whatever the server's clock zone. */
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(d);
const format = (d: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: ZONE, ...options }).format(d);

function card(event: CalendarEvent, past: boolean): string {
  const time = event.allDay ? "All day" : format(event.start, { hour: "numeric", minute: "2-digit" }) + " IST";
  const full = { day: "numeric", month: "short", year: "numeric" } as const;
  // Calendar feeds give an all-day event's end as the following day.
  const last = event.allDay ? new Date(Math.max(+event.start, +event.end - 86400000)) : event.end;
  const until = dayKey(last) === dayKey(event.start) ? "" : `until ${format(last, full)}`;
  const facts = [format(event.start, { weekday: "short", ...full }), until, time, event.place, event.host].filter(Boolean);
  return `<li class="u-card flex gap-4 p-4 ${past ? "opacity-75" : ""}">
    <div class="grid w-16 shrink-0 place-content-center rounded-xl bg-brand-soft py-2 text-center text-brand">
      <span class="text-xl font-bold leading-none">${format(event.start, { day: "numeric" })}</span>
      <span class="text-[11px] uppercase">${format(event.start, { month: "short" })}</span>
    </div>
    <div class="min-w-0 flex-1">
      <p class="font-bold leading-snug"><a href="${esc(event.url)}" target="_blank" rel="noopener noreferrer" class="hover:underline">${esc(event.title)} ↗</a></p>
      <p class="mt-1 text-xs text-muted-foreground">${esc(facts.join(" · "))}</p>
      ${event.kind === "hackathon" ? '<span class="u-chip mt-2 text-[11px]">Hackathon</span>' : ""}
    </div>
  </li>`;
}

function monthGrid(events: CalendarEvent[], month: string, today: string): string {
  const [year, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, m - 1, 1));
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const shift = (by: number) => new Date(Date.UTC(year, m - 1 + by, 1)).toISOString().slice(0, 7);

  const byDay = new Map<string, CalendarEvent[]>();
  for (const e of events) byDay.set(dayKey(e.start), [...(byDay.get(dayKey(e.start)) ?? []), e]);

  const cells = Array.from({ length: first.getUTCDay() }, () => "<div></div>");
  for (let d = 1; d <= days; d++) {
    const key = `${month}-${String(d).padStart(2, "0")}`;
    const items = byDay.get(key) ?? [];
    cells.push(`<div class="min-h-12 overflow-hidden rounded-lg border p-1 sm:min-h-20 ${key === today ? "border-brand" : "border-border"} ${items.length ? "bg-brand-soft" : ""}">
      <span class="text-[11px] text-muted-foreground">${d}</span>
      ${items.map((e) => `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" title="${esc(e.title)}" class="block truncate text-[10px] font-semibold text-brand"><span class="sm:hidden">●</span><span class="hidden sm:inline">${esc(e.title)}</span></a>`).join("")}
    </div>`);
  }

  const arrow = (to: string, label: string, sign: string) =>
    `<a href="/events?month=${to}#calendar" rel="nofollow" aria-label="${label}" class="u-btn u-btn-ghost h-9 px-4">${sign}</a>`;

  return `<section id="calendar" class="u-card p-4">
    <div class="mb-3 flex items-center justify-between">
      ${arrow(shift(-1), "Previous month", "←")}
      <h2 class="text-base font-bold">${format(first, { month: "long", year: "numeric" })}</h2>
      ${arrow(shift(1), "Next month", "→")}
    </div>
    <div class="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<div>${d}</div>`).join("")}</div>
    <div class="mt-1 grid grid-cols-7 gap-1">${cells.join("")}</div>
  </section>`;
}

export async function eventsPage(env: Env, request: Request): Promise<Response> {
  const [luma, listed] = await Promise.all([lumaEvents(), listedEvents(env)]);
  const events = [...(luma ?? []), ...listed];
  const now = new Date();
  const today = dayKey(now);
  const asked = new URL(request.url).searchParams.get("month") ?? "";
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : today.slice(0, 7);

  const upcoming = events.filter((e) => e.end >= now).sort((a, b) => +a.start - +b.start);
  const past = events.filter((e) => e.end < now).sort((a, b) => +b.start - +a.start).slice(0, 30);
  const list = (items: CalendarEvent[], isPast: boolean) => `<ul class="grid gap-3 sm:grid-cols-2">${items.map((e) => card(e, isPast)).join("")}</ul>`;

  return page(env, request, {
    title: "Events and hackathons calendar | Knowvy",
    description: "Upcoming hackathons, workshops and community events in Bhopal and online, all in one calendar.",
    path: "/events",
    maxAge: 300,
    jsonLd: upcoming.length
      ? upcoming.slice(0, 20).map((e) => ({
          "@context": "https://schema.org",
          "@type": "Event",
          name: e.title,
          startDate: e.start.toISOString(),
          endDate: e.end.toISOString(),
          url: e.url,
          location: e.place === "Online" ? { "@type": "VirtualLocation", url: e.url } : { "@type": "Place", name: e.place || "To be announced" },
          organizer: { "@type": "Organization", name: e.host || "Knowvy" },
        }))
      : undefined,
    body: `${heading("Events", "Hackathons, workshops and meetups. Registration happens on each event's official page.")}
      <p class="mb-6"><a href="${CALENDAR_URL}" target="_blank" rel="noopener noreferrer" class="u-btn u-btn-primary h-10 px-5 text-xs">Subscribe on Luma ↗</a></p>
      ${luma ? "" : `<p class="u-card mb-6 p-4 text-sm">The Luma calendar could not be loaded just now. <a href="${CALENDAR_URL}" class="text-brand underline">See it on Luma</a>.</p>`}
      ${monthGrid(events, month, today)}
      <h2 class="mb-4 mt-10 text-lg font-bold">Upcoming</h2>
      ${upcoming.length ? list(upcoming, false) : '<p class="u-card p-6 text-sm text-muted-foreground">Nothing is scheduled right now. Subscribe on Luma to hear about the next one.</p>'}
      ${past.length ? `<h2 class="mb-4 mt-10 text-lg font-bold">Past events</h2>${list(past, true)}` : ""}`,
  });
}
