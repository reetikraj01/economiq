import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getCompanies, getFmcg, getSectors, getSummary } from "@/lib/data";
import { fmtDate, fmtNum } from "@/lib/format";
import { IndicatorLine } from "@/components/indicators";
import { TrendChart } from "@/components/TrendChart";
import { toSeries, monthLabel, SERIES_COLORS } from "@/lib/chart";
import { NewsFeed } from "@/components/NewsFeed";
import { Badge, Callout, NotCollected, PageHeader, Panel, SourceLink } from "@/components/ui";

export const metadata: Metadata = { title: "Consumer & FMCG" };

const THEMES: [string, string[]][] = [
  ["Premiumisation", ["premium"]],
  ["Downtrading", ["downtrad", "down-trad", "value pack", "cheaper"]],
  ["Pack-size changes", ["pack size", "grammage", "bridge pack", "shrinkflation", "sachet"]],
  ["Consumer price sensitivity", ["price hike", "price increase", "raised prices", "hikes milk prices", "raises milk prices", "pricing"]],
  ["Distribution expansion", ["distribution", "direct reach", "outlets", "dark store", "go-to-market"]],
  ["Household purchasing power", ["unemployment", "wage", "income", "rural inflation"]],
  ["Rural consumption", ["rural"]],
  ["Urban consumption", ["urban"]],
  ["Food vs non-food demand", ["food inflation", "home care", "personal care"]],
];

const cell = (v: number | null, suffix = "") => (v === null || v === undefined ? <NotCollected>—</NotCollected> : <span className="num">{fmtNum(v)}{suffix}</span>);

export default function Fmcg() {
  const fmcg = getFmcg();
  const articles = getArticles();
  const rural = getSummary("cpi_rural_yoy"), urban = getSummary("cpi_urban_yoy");
  const hul = fmcg.companies.find((c: any) => c.company_id === "hul");
  const collected = fmcg.companies.filter((c: any) => c.period).length;

  return (
    <div className="space-y-5">
      <PageHeader title="Consumer & FMCG Intelligence" finding={<>Rural inflation (<span className="num">{rural.latest?.value}%</span>) is running above urban (<span className="num">{urban.latest?.value}%</span>), while HUL still delivered <span className="num">{hul.volume_growth}%</span> volume growth in {hul.period}.</>}>
        Company figures come only from company disclosures; industry-level estimates are kept in a separate, labelled section.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Rural vs urban CPI inflation" subtitle="% YoY, 2024=100 series · MoSPI">
          <TrendChart series={[toSeries(rural, SERIES_COLORS[1], "Rural", (p) => monthLabel(p)), toSeries(urban, SERIES_COLORS[2], "Urban", (p) => monthLabel(p))]} unit="% YoY" height={220} />
          <p className="mt-2 text-[11px] text-faint">The rural–urban gap widened from near zero in January to about 1.3 pp by November 2026 – a headwind for mass-market volumes.</p>
        </Panel>
        <Panel title="Demand and cost indicators">
          {["cfpi_combined_yoy", "wpi_manufactured_yoy", "plfs_ur_rural_cws", "plfs_ur_urban_cws", "plfs_lfpr_cws", "pfce_real_growth"].map((id) => <IndicatorLine key={id} s={getSummary(id)} />)}
        </Panel>
      </div>

      <Panel title="FMCG company tracker" subtitle={`Company-specific disclosures · ${collected} of ${fmcg.companies.length} companies collected so far`} right={<Badge tone="good">Company disclosures only</Badge>}>
        <div className="scroll-x">
          <table className="grid-table min-w-[900px] text-sm">
            <thead><tr><th>Company</th><th>Period</th><th className="text-right">Revenue growth</th><th className="text-right">Volume growth</th><th className="text-right">USG</th><th className="text-right">EBITDA (₹ cr)</th><th className="text-right">EBITDA margin</th><th className="text-right">Net profit (₹ cr)</th><th>Rural / urban</th><th>Source</th></tr></thead>
            <tbody>
              {fmcg.companies.map((c: any) => (
                <tr key={c.company_id}>
                  <td><Link href={`/companies/${c.company_id}/`} className="text-ink hover:text-accent">{c.name}</Link></td>
                  <td className="text-xs">{c.period ?? <NotCollected />}{c.declared && <span className="block text-[11px] text-faint">declared {fmtDate(c.declared)}</span>}</td>
                  <td className="text-right">{cell(c.revenue_growth, "%")}</td>
                  <td className="text-right">{cell(c.volume_growth, "%")}</td>
                  <td className="text-right">{cell(c.usg, "%")}</td>
                  <td className="text-right">{cell(c.ebitda_crore)}</td>
                  <td className="text-right">{cell(c.ebitda_margin, "%")}</td>
                  <td className="text-right">{cell(c.net_profit_crore)}{c.net_profit_growth !== null && <span className="num block text-[11px] text-faint">{c.net_profit_growth > 0 ? "+" : ""}{c.net_profit_growth}% YoY</span>}</td>
                  <td className="max-w-[16rem] text-xs text-muted">{c.rural_urban ?? "—"}</td>
                  <td className="text-xs">{c.sources.length ? c.sources.map((s: any) => <SourceLink key={s.url} name={s.name} url={s.url} className="block" />) : c.ir_url ? <SourceLink name="Add from IR page" url={c.ir_url} /> : <NotCollected />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-faint">To add a company’s quarter, edit <code>data/consumption/fmcg-results.json</code> with figures from its results press release and link the release. Leave a field empty rather than estimating it.</p>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`${hul.name} · ${hul.period}`} subtitle="Management commentary and challenges (company disclosure, via media)">
          <div className="space-y-2 text-sm">
            <p><span className="text-xs font-semibold text-accent">Commentary · </span>{hul.commentary}</p>
            <p><span className="text-xs font-semibold text-accent">Rural / urban · </span>{hul.rural_urban}</p>
            <p><span className="text-xs font-semibold text-accent">Challenges · </span>{hul.challenges}</p>
            <Callout tone="warn" title="Sources disagree">{hul.data_quality}</Callout>
          </div>
        </Panel>
        <Panel title="Industry-level estimates" subtitle="NielsenIQ, Kantar and similar – kept separate from company results">
          <Callout title="None collected yet">
            FMCG value and volume growth for the whole industry come from paid panels (NielsenIQ, Kantar). When a public summary is available, add it to <code>industry_estimates</code> in <code>data/consumption/fmcg-results.json</code> with the publisher, report date and period. It will appear here labelled as an industry estimate, never mixed with company figures.
          </Callout>
        </Panel>
      </div>

      <Panel title="Consumer themes tracker" subtitle="Evidence = stories in the newsroom that mention the theme. A theme with no evidence is shown as such.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map(([name, kws]) => {
            const ev = articles.filter((a) => kws.some((k) => `${a.headline} ${a.summary} ${a.business_implications}`.toLowerCase().includes(k))).slice(0, 3);
            return (
              <div key={name} className="rounded-md border border-line bg-panel-2/40 p-3">
                <p className="text-sm font-medium text-ink">{name}</p>
                {ev.length ? (
                  <ul className="mt-1.5 space-y-1">{ev.map((a) => <li key={a.article_id} className="text-xs"><a href={a.article_url} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-accent">{a.headline}</a> <span className="text-faint">· {fmtDate(a.publication_timestamp)}</span></li>)}</ul>
                ) : <p className="mt-1.5 text-xs italic text-faint">No evidence in the archive yet.</p>}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="FMCG and consumer news">
        <NewsFeed compact articles={articles.filter((a) => a.related_sectors.includes("fmcg") || a.category === "fmcg")} sectors={getSectors().sectors.map((s) => ({ id: s.id, name: s.name }))} companies={getCompanies().map((c) => ({ id: c.id, name: c.name }))} />
      </Panel>
    </div>
  );
}
