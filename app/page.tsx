import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BUILD_TIME, getArticles, getBriefing, getDecisions, getGd, getSectors, getStatus, getSummary } from "@/lib/data";
import { CATEGORY_LABELS, fmtDate, fmtDateTime } from "@/lib/format";
import { NewsDeskLatest } from "@/components/NewsDesk";
import { StatTile, BarList } from "@/components/indicators";
import { Freshness } from "@/components/Freshness";
import { Badge, PageHeader, Panel, SourceLink } from "@/components/ui";

// Each tile opens the indicator's explainer page (/indicators/<id>/).
const SNAPSHOT: [string, string][] = [
  ["cpi_combined_yoy", "CPI inflation"], ["wpi_headline_yoy", "WPI inflation"], ["gdp_real_growth", "Real GDP growth"],
  ["repo_rate", "Repo rate"], ["sdf_rate", "SDF rate"], ["crr", "CRR"],
  ["iip_growth", "Industrial production (IIP)"], ["inr_usd", "₹ per US$"], ["forex_reserves", "Forex reserves"],
  ["fiscal_deficit_pct_be", "Fiscal deficit (% of BE, YTD)"],
];

export default function Overview() {
  const cpi = getSummary("cpi_combined_yoy");
  const repo = getSummary("repo_rate");
  const gdp = getSummary("gdp_real_growth");
  const lastDecision = getDecisions().decisions[0];
  const briefing = getBriefing();
  const status = getStatus();
  const articles = getArticles();
  const sectors = getSectors().sectors;
  const gd = getGd().topics.filter((t) => t.provenance === "ai_generated_practice").slice(0, 3);

  const now = Date.parse(BUILD_TIME);
  const recent = articles.filter((a) => now - Date.parse(a.publication_timestamp) <= 31 * 86400000 && !a.is_recycled);
  const radar = sectors
    .map((s) => {
      const hits = recent.filter((a) => a.related_sectors.includes(s.id));
      return { label: s.name, id: s.id, value: hits.reduce((n, a) => n + a.importance_score, 0), count: hits.length };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const snapshotGroups: [string, (a: (typeof articles)[number]) => boolean][] = [
    ["Corporate developments", (a) => a.category === "corporate" || (a.related_companies.length > 0 && ["fmcg", "quick_commerce", "retail", "ecommerce"].includes(a.category))],
    ["Banking & finance", (a) => a.category === "banking"],
    ["FMCG & consumer", (a) => a.category === "fmcg"],
    ["Quick commerce", (a) => a.category === "quick_commerce"],
    ["Agricultural markets", (a) => a.category === "agriculture"],
    ["Sector movements (industry & trade)", (a) => a.category === "trade" || (a.category === "macro" && a.related_sectors.some((x) => ["manufacturing", "energy", "infrastructure"].includes(x)))],
  ];
  const used = new Set<string>();
  const snapshot = snapshotGroups.map(([label, fn]) => {
    const a = articles.filter((x) => fn(x) && !used.has(x.article_id)).sort((x, y) => y.publication_timestamp.localeCompare(x.publication_timestamp))[0];
    if (a) used.add(a.article_id);
    return [label, a] as const;
  });

  const cpiL = cpi.latest!;
  const band = cpi.indicator.target_band!;
  const finding = (
    <>
      CPI inflation at <span className="num">{cpiL.value}%</span> ({cpiL.reference_period}) is {cpiL.value > band[1] ? "above" : cpiL.value < band[0] ? "below" : "inside"} RBI's {band[0]}–{band[1]}% band; the repo rate is{" "}
      <span className="num">{repo.latest!.value.toFixed(2)}%</span> after a <span className="num">{lastDecision.change_bps > 0 ? "+" : ""}{lastDecision.change_bps} bp</span> move on {fmtDate(lastDecision.announcement_date)}, with GDP growing <span className="num">{gdp.latest!.value}%</span>.
    </>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Overview · What is happening in the Indian economy and business environment?" finding={finding} />

      <Link href="/indicators/" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm hover:border-accent/60">
        <span className="font-medium text-ink">New to these numbers?</span>
        <span className="text-muted">Click any tile to see what it means, how it affects the rural and urban economy, and the evidence — or start with the guided list of 20 key indicators.</span>
        <span className="ml-auto inline-flex items-center gap-1 text-accent">Indicator explainers <ArrowRight className="h-3.5 w-3.5" aria-hidden /></span>
      </Link>

      <section aria-label="Economic snapshot" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {SNAPSHOT.map(([id, label]) => <StatTile key={id} s={getSummary(id)} label={label} />)}
      </section>

      {/* Shows only in the Claude-hosted copy, once stories have been fetched on the News page. */}
      <NewsDeskLatest />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Daily briefing" subtitle={`${briefing.window_note} Generated ${fmtDateTime(briefing.generated_at)}.`} right={<Link href="/news/" className="text-xs text-accent hover:underline">All news →</Link>}>
          <ol className="divide-y divide-line">
            {briefing.items.map((it, i) => (
              <li key={it.article_id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                  <span className="num text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <Badge tone="accent">{it.category_label}</Badge>
                  {it.sector && (sectors.find((s) => s.id === it.sector)?.name ?? it.sector) !== it.category_label && <Badge>{sectors.find((s) => s.id === it.sector)?.name ?? it.sector}</Badge>}
                  <span>{it.source}</span><span>·</span><span>{fmtDate(it.publication_timestamp)}</span>
                  {it.older_than_24h && <Badge tone="warn" title="Published more than 24 hours before this briefing">Older</Badge>}
                </div>
                <a href={it.link} target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium text-ink hover:text-accent">{it.headline}</a>
                <p className="mt-1 text-sm text-muted">{it.summary}</p>
                <p className="mt-1 text-sm text-ink/85"><span className="text-xs font-semibold text-accent">Why it matters · </span>{it.business_significance}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="space-y-5">
          <Freshness status={status} buildTime={BUILD_TIME} compact />
          <Panel title="Sector radar" subtitle="Weighted by importance of news in the archive, last 31 days">
            <BarList rows={radar.map((r) => ({ label: r.label, value: r.value, display: `${r.count}`, sub: r.count === 1 ? "story" : "stories" }))} note="Bar length = summed importance score; the number is the story count." />
          </Panel>
        </div>
      </div>

      <Panel title="Business snapshot" subtitle="Latest item per theme from the newsroom">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.map(([label, a]) => {
            return (
              <div key={label} className="rounded-md border border-line bg-panel-2/40 p-3">
                <p className="text-[11px] font-medium text-accent">{label}</p>
                {a ? (
                  <>
                    <a href={a.article_url} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm font-medium text-ink hover:text-accent">{a.headline}</a>
                    <p className="mt-1 text-[11px] text-faint">{a.publisher} · {fmtDate(a.publication_timestamp)} · {CATEGORY_LABELS[a.category]}</p>
                  </>
                ) : <p className="mt-1 text-xs text-faint">No item in the archive yet.</p>}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="GD radar" subtitle="Three practice topics built from current data – AI-generated, not verified past GD topics" right={<Link href="/gd/" className="text-xs text-accent hover:underline">GD Intelligence →</Link>}>
        <div className="grid gap-3 md:grid-cols-3">
          {gd.map((t) => (
            <Link key={t.id} href={`/gd/#${t.id}`} className="group rounded-md border border-line bg-panel-2/40 p-3 hover:border-line-2">
              <Badge tone="serious">AI practice topic</Badge>
              <p className="mt-2 text-sm font-medium text-ink group-hover:text-accent">{t.title}</p>
              <p className="mt-1 text-xs text-muted">{t.why_now}</p>
              {t.statistics[0] && <p className="mt-2 text-[11px] text-faint">Key stat: {t.statistics[0].text} – {t.statistics[0].source_name}</p>}
              <span className="mt-2 inline-flex items-center gap-1 text-xs text-accent">Arguments, stakeholders, conclusion <ArrowRight className="h-3 w-3" /></span>
            </Link>
          ))}
        </div>
      </Panel>

      <p className="text-[11px] text-faint">
        Snapshot tiles show the latest stored observation for each indicator with its reference period and publication date. Sources: see each indicator on the <Link href="/economy/" className="text-accent">Indian Economy</Link> page, or the <SourceLink name="RBI policy statement" url={lastDecision.source_url} />.
      </p>
    </div>
  );
}
