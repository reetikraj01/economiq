import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticles, getCompanies, getGd, getSectors, getSummaries } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { IndicatorLine } from "@/components/indicators";
import { NewsFeed } from "@/components/NewsFeed";
import { Badge, Callout, ListBlock, NotCollected, PageHeader, Panel, SourceLink } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getSectors().sectors.map((s) => ({ slug: s.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: getSectors().sectors.find((s) => s.id === slug)?.name ?? "Sector" };
}

const TYPE: Record<string, [string, "good" | "accent" | "warn" | "neutral"]> = {
  realised: ["Realised (official)", "good"], realised_company: ["Company-reported", "good"], estimate: ["Estimate", "warn"], forecast: ["Forecast", "accent"],
};

export default async function SectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getSectors().sectors.find((x) => x.id === slug);
  if (!s) notFound();
  const companies = getCompanies();
  const gd = getGd().topics;
  const sums = getSummaries();
  const articles = getArticles().filter((a) => a.related_sectors.includes(s.id));

  return (
    <div className="space-y-5">
      <nav className="text-xs text-faint"><Link href="/sectors/" className="text-accent hover:underline">Sector Intelligence</Link> / {s.name}</nav>
      <PageHeader title={`Sector · priority ${s.priority}`} finding={s.name}>{s.overview}</PageHeader>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Key metrics" subtitle="Realised figures and estimates, each with its source">
          {s.key_metrics.length ? (
            <ul className="divide-y divide-line">
              {s.key_metrics.map((m) => (
                <li key={m.label} className="flex flex-wrap items-start justify-between gap-2 py-2 first:pt-0">
                  <div><p className="text-sm text-ink">{m.label}</p><SourceLink name={m.source_name} url={m.source_url} /></div>
                  <div className="text-right"><p className="num text-sm text-ink">{m.value}</p><Badge tone={TYPE[m.type]?.[1] ?? "neutral"}>{TYPE[m.type]?.[0] ?? m.type}</Badge></div>
                </li>
              ))}
            </ul>
          ) : <NotCollected>No sourced metrics yet</NotCollected>}
        </Panel>
        <Panel title="Market size and growth projections" subtitle="Forecasts are shown only with source, publication date, horizon and methodology">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Market size</h3>
          {s.market_size.length ? s.market_size.map((m) => <p key={m.label} className="text-sm">{m.label}: <span className="num">{m.value}</span> <SourceLink name={m.source_name} url={m.source_url} /></p>) : <p><NotCollected>Not yet sourced – add a figure with its publisher and date</NotCollected></p>}
          <h3 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-faint">Growth projections</h3>
          {s.growth_projections.length ? (
            <div className="scroll-x"><table className="grid-table text-xs"><thead><tr><th>Projection</th><th>Value</th><th>Horizon</th><th>Published</th><th>Method</th><th>Source</th></tr></thead><tbody>
              {s.growth_projections.map((g) => <tr key={g.label}><td>{g.label}</td><td className="num">{g.value}</td><td>{g.horizon}</td><td>{fmtDate(g.publication_date)}</td><td>{g.methodology}</td><td><SourceLink name={g.source_name} url={g.source_url} /></td></tr>)}
            </tbody></table></div>
          ) : <p><NotCollected>No sourced forecast yet</NotCollected></p>}
          <Callout tone="warn"><span className="text-xs">Forecasts are not realised performance. Compare forecasts only when their horizons and methods match.</span></Callout>
        </Panel>
      </div>

      <Panel title="Industry analysis" subtitle="ECONOMIQ analysis – qualitative, to be refined with sourced research">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <ListBlock title="Demand drivers" items={s.demand_drivers} />
          <ListBlock title="Supply-side factors" items={s.supply_side} />
          <ListBlock title="Regulatory environment" items={s.regulatory_environment} />
          <ListBlock title="Challenges" items={s.challenges} />
          <ListBlock title="Opportunities" items={s.opportunities} />
          <div>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-faint">Competitive landscape</h3>
            <p className="text-sm text-ink/90">{s.competitive_landscape}</p>
          </div>
        </div>
        <div className="mt-4 border-t border-line pt-3">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Future outlook</h3>
          <p className="text-sm text-ink/90">{s.outlook}</p>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Major companies">
          {s.major_companies.length ? (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {s.major_companies.map((id) => {
                const c = companies.find((x) => x.id === id)!;
                return <li key={id}><Link href={`/companies/${id}/`} className="text-sm text-accent hover:underline">{c.name}</Link>{c.recruitment.status === "documented_2023_25" && <span className="ml-1.5"><Badge tone="good">in recruiter brief</Badge></span>}</li>;
              })}
            </ul>
          ) : <NotCollected>No companies linked yet</NotCollected>}
        </Panel>
        <Panel title="Relevant indicators and GD topics">
          {s.indicators.map((id) => <IndicatorLine key={id} s={sums.get(id)!} />)}
          {!s.indicators.length && <NotCollected>No indicators linked</NotCollected>}
          <ul className="mt-3 space-y-1">
            {s.gd_topics.map((id) => {
              const t = gd.find((x) => x.id === id);
              return t ? <li key={id} className="text-sm"><Link href={`/gd/#${id}`} className="text-accent hover:underline">{t.title}</Link> <Badge tone={t.provenance === "ai_generated_practice" ? "serious" : "neutral"}>{t.provenance === "ai_generated_practice" ? "AI practice" : "general theme"}</Badge></li> : null;
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent developments" subtitle="Newsroom stories tagged with this sector">
        {articles.length ? <NewsFeed compact articles={articles} sectors={getSectors().sectors.map((x) => ({ id: x.id, name: x.name }))} companies={companies.map((c) => ({ id: c.id, name: c.name }))} /> : <NotCollected>No stories tagged yet – the daily collector will add them.</NotCollected>}
      </Panel>
    </div>
  );
}
