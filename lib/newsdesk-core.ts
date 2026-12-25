// Pure logic for the live GD/PI news desk (no React, no browser APIs), so it can be unit-tested.
// Stories are found by Claude's web search from inside the Claude-hosted copy of the dashboard,
// checked here, and saved one document per collection day in the artifact's database.

export const DESK_CATEGORIES: [string, string][] = [
  ["economy", "Economy"],
  ["banking", "Banking, RBI & markets"],
  ["agri_rural", "Agriculture & rural"],
  ["coop_dairy", "Cooperatives & dairy"],
  ["fmcg_retail", "FMCG, retail & e-commerce"],
  ["corporate", "Companies & startups"],
  ["policy", "Government policy & budget"],
  ["world_trade", "World affairs & trade"],
  ["tech", "Technology & AI"],
  ["energy_climate", "Energy, climate & ESG"],
  ["social", "Jobs, health & education"],
];
export const DESK_CATEGORY_IDS = DESK_CATEGORIES.map(([id]) => id);
export const deskCategoryLabel = (id: string) => DESK_CATEGORIES.find(([k]) => k === id)?.[1] ?? id;

export interface DeskItem {
  id: string;
  headline: string;
  publisher: string;
  url: string;
  published: string; // YYYY-MM-DD
  category: string;
  summary: string;
  key_figures: string;
  why_it_matters: string;
  gd_angle: string;
  pi_question: string;
  importance: number; // 1–5
  collected_at: string; // ISO timestamp
}

export interface DeskDay {
  date: string; // collection day, YYYY-MM-DD (India time)
  updated_at: string;
  items: DeskItem[];
  fetches: { at: string; period_days: number; found: number; saved: number; dropped: number }[];
  /** Stories the viewer removed, so later fetches do not bring them back. */
  removed?: { id: string; url: string; headline: string }[];
}

/** Today's date in India as YYYY-MM-DD. */
export function istDate(d: Date = new Date()) {
  return new Date(d.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
}
export function addDays(ymd: string, n: number) {
  const t = Date.parse(ymd + "T00:00:00Z") + n * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

/** Lower-case host without www, path without trailing slash, no query or hash. */
export function normUrl(u: string) {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, "").toLowerCase()}${x.pathname.replace(/\/+$/, "")}`;
  } catch {
    return "";
  }
}

const STOP = new Set("a an the of to in on for and or by with at from as is are be its it this that after over into amid says said".split(" "));
const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w)));
/** Word-overlap similarity of two headlines, 0–1. */
export function headlineSimilarity(a: string, b: string) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n);
}

/** Pull the first JSON array out of a reply (whole reply, a ``` fence, or first "[" to last "]"). */
export function parseJsonArray(text: string): unknown[] | null {
  const tries = [text.trim()];
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) tries.push(fence[1].trim());
  const a = text.indexOf("["), b = text.lastIndexOf("]");
  if (a >= 0 && b > a) tries.push(text.slice(a, b + 1));
  for (const t of tries) {
    try {
      const v = JSON.parse(t);
      if (Array.isArray(v)) return v;
      if (v && typeof v === "object" && Array.isArray((v as { items?: unknown }).items)) return (v as { items: unknown[] }).items;
    } catch {
      /* try the next form */
    }
  }
  return null;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const shortHash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};

export interface CheckResult { items: DeskItem[]; dropped: { headline: string; reason: string }[] }

/**
 * Keep only stories that are safe to show: an https link that appeared in Claude's search
 * results, a real date inside the requested window, a known category, and the text fields.
 * Duplicates of already-saved stories (same link, or a near-identical headline) are dropped.
 */
export function checkItems(raw: unknown[], opts: { sources: string[]; from: string; to: string; existing: DeskItem[]; now: string }): CheckResult {
  const srcSet = new Set(opts.sources.map(normUrl).filter(Boolean));
  const items: DeskItem[] = [];
  const dropped: CheckResult["dropped"] = [];
  const seenUrls = new Set(opts.existing.map((e) => normUrl(e.url)));
  const seenHeads = opts.existing.map((e) => e.headline);
  for (const r of raw) {
    const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const headline = str(o.headline, 220);
    const url = str(o.url, 600);
    const published = str(o.published, 10);
    const drop = (reason: string) => dropped.push({ headline: headline || "(no headline)", reason });
    if (!headline) { drop("no headline"); continue; }
    if (!/^https:\/\//i.test(url) || !normUrl(url)) { drop("link is not an https web address"); continue; }
    if (!srcSet.has(normUrl(url))) { drop("link was not among the web-search results"); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(published) || Number.isNaN(Date.parse(published))) { drop("no valid publication date"); continue; }
    if (published < opts.from || published > opts.to) { drop(`published ${published}, outside ${opts.from} – ${opts.to}`); continue; }
    const category = DESK_CATEGORY_IDS.includes(str(o.category, 40)) ? str(o.category, 40) : "";
    if (!category) { drop("unknown category"); continue; }
    const summary = str(o.summary, 600);
    if (!summary) { drop("no summary"); continue; }
    const nu = normUrl(url);
    if (seenUrls.has(nu)) { drop("already saved (same link)"); continue; }
    if (seenHeads.some((h) => headlineSimilarity(h, headline) >= 0.75)) { drop("already saved (same story)"); continue; }
    const imp = Math.round(Number(o.importance));
    items.push({
      id: shortHash(nu),
      headline,
      publisher: str(o.publisher, 80) || new URL(url).hostname.replace(/^www\./, ""),
      url,
      published,
      category,
      summary,
      key_figures: str(o.key_figures, 300),
      why_it_matters: str(o.why_it_matters, 400),
      gd_angle: str(o.gd_angle, 400),
      pi_question: str(o.pi_question, 300),
      importance: imp >= 1 && imp <= 5 ? imp : 3,
      collected_at: opts.now,
    });
    seenUrls.add(nu);
    seenHeads.push(headline);
  }
  return { items, dropped };
}

/** The instruction sent to Claude (with web search) when the viewer presses "Fetch latest news". */
export function buildPrompt(opts: { today: string; from: string; to: string; count: number; focus: string[]; recentHeadlines: string[] }) {
  const cats = (opts.focus.length ? DESK_CATEGORIES.filter(([id]) => opts.focus.includes(id)) : DESK_CATEGORIES).map(([id, label]) => `${id} (${label})`).join(", ");
  const avoid = opts.recentHeadlines.slice(0, 40).map((h) => `- ${h}`).join("\n");
  return `You are the news desk for an Indian MBA student in Agribusiness Management (Tribhuvan Sahakari University, formerly IRMA, Anand) preparing for group discussions (GD) and personal interviews (PI) with recruiters in agribusiness, rural development, cooperatives, FMCG, banking and finance, and consulting.

Today is ${opts.today} (India). Use web search to find the ${opts.count} most important news stories published between ${opts.from} and ${opts.to} (inclusive) that such a candidate should know. Spread them across these areas: ${cats}. Prefer original reporting from reputable outlets and official sources (RBI, PIB, ministries, regulators). Skip opinion columns, stock tips, celebrity, sport and crime news.
${avoid ? `\nThese stories are already saved, so do not return them again:\n${avoid}\n` : ""}
Reply with only a JSON array and no other text. Each element:
{"headline": string, "publisher": string, "url": "https://… (the article you found)", "published": "YYYY-MM-DD", "category": one of [${(opts.focus.length ? opts.focus : DESK_CATEGORY_IDS).map((c) => `"${c}"`).join(", ")}], "summary": "two sentences in your own words", "key_figures": "the key numbers with units, or empty", "why_it_matters": "one sentence on the impact for India's economy, rural or urban", "gd_angle": "one sentence giving two sides a GD could debate", "pi_question": "one question an interviewer might ask about it", "importance": 1-5}

Rules: use only URLs of articles that appeared in your search results; give the article's own publication date; if you are unsure of the date or the facts, leave the story out. Do not invent anything.`;
}

/** Plain-text version of stories, for copying into notes. */
export function itemsAsText(items: DeskItem[]) {
  return items
    .map((i) => [
      `• ${i.headline} (${i.publisher}, ${i.published})`,
      `  ${i.summary}`,
      i.key_figures && `  Key figures: ${i.key_figures}`,
      i.why_it_matters && `  Why it matters: ${i.why_it_matters}`,
      i.gd_angle && `  GD angle: ${i.gd_angle}`,
      i.pi_question && `  PI question: ${i.pi_question}`,
      `  Source: ${i.url}`,
    ].filter(Boolean).join("\n"))
    .join("\n\n");
}
