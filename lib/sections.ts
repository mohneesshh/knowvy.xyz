/* The profile lists a member fills in. Used by the app and by the Worker, so no imports here. */

export type Entry = Record<string, string>;

export const SECTIONS = [
  {
    key: "experience",
    title: "Experience",
    fields: [["title", "Role"], ["company", "Company or organisation"], ["period", "When (e.g. 2025 – now)"], ["about", "What you did"]],
  },
  {
    key: "education",
    title: "Education",
    fields: [["school", "College or school"], ["degree", "Course or degree"], ["period", "When (e.g. 2023 – 2027)"]],
  },
  {
    key: "projects",
    title: "Projects",
    fields: [["name", "Project name"], ["url", "Link (https://…)"], ["about", "What it does"]],
  },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

/** First field is the entry's title; "period" and "about" are shown apart; the rest form the subtitle. */
export function entryParts(key: SectionKey, entry: Entry) {
  const fields = SECTIONS.find((s) => s.key === key)!.fields;
  const [first, ...rest] = fields.map(([name]) => name);
  return {
    title: entry[first] ?? "",
    subtitle: rest.filter((n) => !["period", "about", "url"].includes(n)).map((n) => entry[n]).filter(Boolean).join(" · "),
    period: entry.period ?? "",
    about: entry.about ?? "",
    url: entry.url?.startsWith("https://") ? entry.url : "",
  };
}
