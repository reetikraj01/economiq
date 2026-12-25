// Build the daily briefing (5–10 items) from the news archive.
import { importanceScore, CATEGORIES } from "./news-utils.mjs";

const DAY = 86400000;
const WINDOWS = [
  { days: 1, note: "Developments published in the last 24 hours." },
  { days: 3, note: "Fewer than five new items in 24 hours – showing the last 3 days." },
  { days: 7, note: "Fewer than five items in 3 days – showing the last 7 days." },
  { days: 31, note: "Few new items this week – showing the most important developments of the past month. Older items are marked." },
];

export function buildBriefing(articles, { now = new Date(), recruiterIds = new Set(), max = 10, min = 5 } = {}) {
  const scored = articles
    .filter((a) => !a.is_recycled)
    .map((a) => ({ a, score: importanceScore(a, { now, recruiterIds }), age: (now - Date.parse(a.publication_timestamp)) / DAY }))
    .filter((x) => x.age >= -1);
  let chosen = [], note = WINDOWS[0].note, windowDays = 1;
  for (const w of WINDOWS) {
    const pool = scored.filter((x) => x.age <= w.days).sort((p, q) => q.score - p.score);
    const perCat = {};
    chosen = [];
    for (const x of pool) {
      perCat[x.a.category] = (perCat[x.a.category] || 0) + 1;
      if (perCat[x.a.category] > 3) continue;
      chosen.push(x);
      if (chosen.length >= max) break;
    }
    note = w.note; windowDays = w.days;
    if (chosen.length >= min) break;
  }
  return {
    schema_version: 1,
    briefing_date: new Date(now.getTime() + 5.5 * 3600000).toISOString().slice(0, 10),
    generated_at: now.toISOString(),
    window_days: windowDays,
    window_note: note,
    items: chosen.map(({ a, score, age }) => ({
      article_id: a.article_id,
      headline: a.headline,
      publication_timestamp: a.publication_timestamp,
      source: a.publisher,
      category: a.category,
      category_label: CATEGORIES[a.category]?.label || a.category,
      summary: a.summary,
      business_significance: a.business_implications,
      sector: (a.related_sectors || [])[0] || null,
      link: a.article_url,
      importance_score: score,
      older_than_24h: age > 1,
    })),
  };
}
