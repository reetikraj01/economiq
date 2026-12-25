"use client";
// Searchable, filterable news feed with expandable cards.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import type { Article } from "@/lib/types";
import { CATEGORY_LABELS, fmtDate, fmtDateTime } from "@/lib/format";

type Opt = { id: string; name: string };
const DAY = 86400000;

export function NewsFeed({ articles, sectors, companies, initialSector = "", compact = false }: { articles: Article[]; sectors: Opt[]; companies: Opt[]; initialSector?: string; compact?: boolean }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [sector, setSector] = useState(initialSector);
  const [range, setRange] = useState("all");
  const [sort, setSort] = useState("smart");
  const [showRecycled, setShowRecycled] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const cats = useMemo(() => [...new Set(articles.map((a) => a.category))].sort(), [articles]);
  const sectorName = (id: string) => sectors.find((s) => s.id === id)?.name ?? id;
  const companyName = (id: string) => companies.find((c) => c.id === id)?.name ?? id;

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const ref = now ?? Date.now();
    const maxAge = range === "24h" ? DAY : range === "7d" ? 7 * DAY : range === "30d" ? 30 * DAY : Infinity;
    const out = articles.filter((a) => {
      if (cat && a.category !== cat) return false;
      if (sector && !a.related_sectors.includes(sector)) return false;
      if (!showRecycled && a.is_recycled) return false;
      if (ref - Date.parse(a.publication_timestamp) > maxAge) return false;
      if (t && !`${a.headline} ${a.summary} ${a.publisher} ${a.key_figures.join(" ")} ${a.related_companies.map(companyName).join(" ")}`.toLowerCase().includes(t)) return false;
      return true;
    });
    const fresh = (a: Article) => ref - Date.parse(a.publication_timestamp) <= DAY;
    return out.sort((a, b) => {
      if (sort === "importance") return b.importance_score - a.importance_score;
      if (sort === "smart" && fresh(a) !== fresh(b)) return fresh(a) ? -1 : 1;
      if (sort === "smart" && fresh(a) && fresh(b)) return b.importance_score - a.importance_score;
      return b.publication_timestamp.localeCompare(a.publication_timestamp);
    });
  }, [articles, q, cat, sector, range, sort, showRecycled, now]); // eslint-disable-line react-hooks/exhaustive-deps

  const sel = "h-9 rounded border border-line bg-panel px-2 text-ink";
  return (
    <div>
      {!compact && (
        <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
          <input id="news-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headlines, figures, companies" aria-label="Search news" className={`${sel} placeholder:text-faint`} />
          <select id="news-cat" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className={sel}><option value="">All categories</option>{cats.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c] ?? c}</option>)}</select>
          <select id="news-sector" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector" className={sel}><option value="">All sectors</option>{sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <select id="news-range" value={range} onChange={(e) => setRange(e.target.value)} aria-label="Published within" className={sel}><option value="all">Any date</option><option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></select>
          <select id="news-sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className={sel}><option value="smart">Last 24h first</option><option value="newest">Newest</option><option value="importance">Importance</option></select>
          <label className="flex items-center gap-1.5 text-xs text-muted sm:col-span-2 lg:col-span-5"><input id="news-recycled" type="checkbox" checked={showRecycled} onChange={(e) => setShowRecycled(e.target.checked)} /> Include stories flagged as recycled (older news re-published)</label>
        </div>
      )}
      <p className="mb-2 text-xs text-faint">{list.length} of {articles.length} stories · dates shown are original publication dates (IST)</p>
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.article_id} className="rounded-lg border border-line bg-panel">
            <details>
              <summary className="block p-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                  <span className="rounded border border-accent/40 px-1.5 text-accent">{CATEGORY_LABELS[a.category] ?? a.category}</span>
                  <span className={`rounded border px-1.5 ${a.source_tier === 1 ? "border-good/40 text-good" : "border-line-2 text-muted"}`}>{a.source_tier === 1 ? "Official" : a.source_tier === 2 ? "Research" : "Media"}</span>
                  {a.is_recycled && <span className="rounded border border-warn/50 px-1.5 text-warn" title={a.recycled_reason}>Recycled</span>}
                  {now !== null && now - Date.parse(a.publication_timestamp) <= DAY && <span className="rounded border border-good/40 px-1.5 text-good">Last 24h</span>}
                  <span>{a.publisher}</span><span>·</span><time dateTime={a.publication_timestamp}>{a.publication_time_precision === "date" ? fmtDate(a.publication_timestamp) : fmtDateTime(a.publication_timestamp)}</time>
                  <span className="num ml-auto" title="Importance score (0–100)">{a.importance_score}</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                </div>
                <p className="mt-1 font-medium text-ink">{a.headline}</p>
                {!compact && <p className="mt-1 text-sm text-muted">{a.summary}</p>}
                {a.key_figures.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">{a.key_figures.map((f) => <span key={f} className="num rounded bg-panel-2 px-1.5 py-0.5 text-[11px] text-ink">{f}</span>)}</div>
                )}
              </summary>
              <div className="space-y-2 border-t border-line px-3 py-3 text-sm">
                {compact && <p className="text-muted">{a.summary}</p>}
                <p><span className="text-xs font-semibold text-accent">Business implications{a.implications_origin === "rule_template" ? " (automatic pointer)" : ""} · </span>{a.business_implications}</p>
                {a.related_companies.length > 0 && <p className="text-xs text-muted">Companies: {a.related_companies.map((id, i) => <span key={id}>{i > 0 && ", "}<Link className="text-accent hover:underline" href={`/companies/${id}/`}>{companyName(id)}</Link></span>)}</p>}
                {a.related_sectors.length > 0 && <p className="text-xs text-muted">Sectors: {a.related_sectors.map((id, i) => <span key={id}>{i > 0 && ", "}<Link className="text-accent hover:underline" href={`/sectors/${id}/`}>{sectorName(id)}</Link></span>)}</p>}
                {a.is_recycled && <p className="text-xs text-warn">Flagged as recycled: {a.recycled_reason}</p>}
                <p className="flex flex-wrap items-center gap-3 text-xs">
                  <a href={a.article_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">Read original <ExternalLink className="h-3 w-3" /></a>
                  <span className="text-faint">Collected {fmtDate(a.collection_timestamp)} · {a.origin === "rss" ? "via RSS" : "added during manual research"}</span>
                </p>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {!list.length && <p className="rounded-lg border border-line bg-panel p-6 text-center text-sm text-muted">No stories match. Try a wider date range – the archive only grows when the daily workflow runs.</p>}
    </div>
  );
}
