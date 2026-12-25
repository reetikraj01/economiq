import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getCompanies, getQuickCommerce, getSectors } from "@/lib/data";
import { fmtNum } from "@/lib/format";
import { BarList } from "@/components/indicators";
import { NewsFeed } from "@/components/NewsFeed";
import { Badge, PageHeader, Panel, SourceLink } from "@/components/ui";

export const metadata: Metadata = { title: "Retail & Quick Commerce" };

function Cell({ m }: { m: any }) {
  if (!m || m.value === null) return <span className={`text-[11px] italic ${m?.status === "not_disclosed" ? "text-faint" : "text-muted"}`}>{m?.status === "not_disclosed" ? "Not disclosed" : "Not yet collected"}</span>;
  return (
    <span>
      <span className="num text-ink">{fmtNum(m.value)}</span> <span className="text-[11px] text-muted">{m.unit}</span>
      {m.status === "estimate" && <Badge tone="warn">estimate</Badge>}
      <span className="block text-[11px] text-faint">{m.period} · <a href={m.source_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">source</a></span>
    </span>
  );
}

export default function RetailQC() {
  const qc = getQuickCommerce();
  const P = qc.platforms as any[];
  const articles = getArticles();
  const share = P.filter((p) => p.order_share.value !== null);
  const top10 = P.filter((p) => p.dark_stores_top10_cities.value !== null).sort((a, b) => b.dark_stores_top10_cities.value - a.dark_stores_top10_cities.value);

  return (
    <div className="space-y-5">
      <PageHeader title="Retail, E-commerce & Quick Commerce" finding={<>Blinkit handles an estimated <span className="num">{share[0]?.order_share.value}%</span> of top-three quick-commerce orders and is the only one of the three reporting positive adjusted EBITDA.</>}>
        “Not disclosed” means the company does not publish the figure; “Not yet collected” means it may be public but has not been added. ECONOMIQ never estimates a missing value.
      </PageHeader>

      <Panel title="Platform comparison" subtitle="Each cell shows its period and source. Different cells may have different dates – compare with care.">
        <div className="scroll-x">
          <table className="grid-table min-w-[980px] text-sm">
            <thead><tr><th className="w-36">Metric</th>{P.map((p) => <th key={p.id}>{p.company_id ? <Link href={`/companies/${p.company_id}/`} className="hover:text-accent">{p.name}</Link> : p.name}<span className="block text-[11px] font-normal text-faint">{p.parent}</span></th>)}</tr></thead>
            <tbody>
              {qc.metrics.map((k: string) => (
                <tr key={k}><td className="w-36 text-xs text-muted">{qc.metric_labels[k]}</td>{P.map((p) => <td key={p.id}><Cell m={p[k]} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Dark stores in India’s top 10 cities" subtitle="Same source and date for every platform: CLSA Quick Commerce Map, Aug 2026">
          <BarList rows={top10.map((p) => ({ label: p.name, value: p.dark_stores_top10_cities.value }))} note="Source: Outlook Business citing CLSA (Aug 2026). National store counts differ and are in the table above." />
        </Panel>
        <Panel title="Share of orders among the top three" subtitle="Estimate · Business Today, 12 Dec 2026">
          <BarList rows={share.map((p) => ({ label: p.name, value: p.order_share.value, display: `${p.order_share.value}%` }))} note="An estimate from daily order run-rates, not company-reported market share." />
        </Panel>
      </div>

      <Panel title="Industry figures" subtitle="Forecasts and estimates are labelled with their source, horizon and method">
        <ul className="divide-y divide-line">
          {qc.industry.map((f: any) => (
            <li key={f.label} className="flex flex-wrap items-start justify-between gap-2 py-2.5 first:pt-0">
              <div>
                <p className="text-sm text-ink">{f.label}</p>
                <SourceLink name={f.source_name} url={f.source_url} />
                {f.type === "forecast" && <p className="text-[11px] text-faint">Horizon: {f.horizon} · Methodology: {f.methodology}</p>}
              </div>
              <div className="text-right"><span className="num text-ink">{f.value}</span> <Badge tone={f.type === "forecast" ? "accent" : f.type === "estimate" ? "warn" : "neutral"}>{f.type.replace("_", " ")}</Badge></div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Retail, e-commerce and quick-commerce news">
        <NewsFeed compact articles={articles.filter((a) => a.related_sectors.some((s) => ["quick_commerce", "retail", "ecommerce"].includes(s)))} sectors={getSectors().sectors.map((s) => ({ id: s.id, name: s.name }))} companies={getCompanies().map((c) => ({ id: c.id, name: c.name }))} />
      </Panel>
    </div>
  );
}
