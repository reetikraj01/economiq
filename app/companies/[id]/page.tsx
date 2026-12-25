import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticles, getCompanies, getFmcg, getQuickCommerce, getSectors } from "@/lib/data";
import { fmtDate, fmtNum } from "@/lib/format";
import { NewsFeed } from "@/components/NewsFeed";
import { Badge, Callout, NotCollected, PageHeader, Panel, SourceLink } from "@/components/ui";

export const dynamicParams = false;
export function generateStaticParams() {
  return getCompanies().map((c) => ({ id: c.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: getCompanies().find((c) => c.id === id)?.name ?? "Company" };
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getCompanies().find((x) => x.id === id);
  if (!c) notFound();
  const sectors = getSectors().sectors;
  const sector = sectors.find((s) => s.id === c.sector);
  const results = getFmcg().companies.find((r: any) => r.company_id === c.id && r.period);
  const qc = (getQuickCommerce().platforms as any[]).find((p) => p.company_id === c.id);
  const news = getArticles().filter((a) => a.related_companies.includes(c.id));
  const rows: [string, string][] = [["Business model", c.business_model], ["Major products and services", c.products], ["Revenue sources", c.revenue_sources], ["Market position", c.market_position], ["Competitors", c.competitors.join(", ")], ["Major challenges", c.challenges], ["Regulatory exposure", c.regulatory_exposure]];

  return (
    <div className="space-y-5">
      <nav className="text-xs text-faint"><Link href="/companies/" className="text-accent hover:underline">Corporate Intelligence</Link> / {c.name}</nav>
      <PageHeader title={`${sector?.name ?? c.sector} · ${c.listing}`} finding={c.name}>{c.ownership}</PageHeader>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Profile" subtitle={c.profile_basis}>
          <dl className="divide-y divide-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-2 first:pt-0 sm:grid-cols-[11rem_minmax(0,1fr)]"><dt className="text-xs text-muted">{k}</dt><dd className="text-sm text-ink/90">{v || <NotCollected />}</dd></div>
            ))}
          </dl>
        </Panel>
        <div className="space-y-5">
          <Panel title="TSU/IRMA recruitment status">
            {c.recruitment.status === "documented_2023_25" ? <Badge tone="good">In recruiter brief (2023–25 ecosystem)</Badge> : <Badge>Not in recruiter brief</Badge>}
            <p className="mt-2 text-xs text-muted">{c.recruitment.note}</p>
          </Panel>
          <Panel title="Relevant GD themes">
            <ul className="flex flex-wrap gap-1.5">{c.gd_themes.map((t) => <li key={t}><Badge tone="accent">{t}</Badge></li>)}</ul>
            <Link href="/gd/" className="mt-2 inline-block text-xs text-accent hover:underline">Open GD Intelligence →</Link>
          </Panel>
          {c.ir_url && <Panel title="Investor relations"><SourceLink name="Official results and annual reports" url={c.ir_url} /></Panel>}
        </div>
      </div>

      <Panel title="Latest financial results" subtitle="Company disclosures only – nothing is estimated">
        {results ? (
          <div className="space-y-2 text-sm">
            <p className="text-xs text-muted">{results.period} · declared {fmtDate(results.declared)}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[["Revenue growth", results.revenue_growth, "%"], ["Volume growth", results.volume_growth, "%"], ["Underlying sales growth", results.usg, "%"], ["EBITDA", results.ebitda_crore, " ₹ cr"], ["Net profit", results.net_profit_crore, " ₹ cr"], ["Profit growth", results.net_profit_growth, "%"]].map(([k, v, u]) => (
                <div key={k as string} className="rounded border border-line p-2"><p className="text-[11px] text-muted">{k}</p><p className="num text-ink">{v === null ? "—" : `${fmtNum(v as number)}${u}`}</p></div>
              ))}
            </div>
            <p><span className="text-xs font-semibold text-accent">Management commentary · </span>{results.commentary}</p>
            {results.data_quality && <Callout tone="warn" title="Sources disagree">{results.data_quality}</Callout>}
            <p className="flex flex-wrap gap-3">{results.sources.map((s: any) => <SourceLink key={s.url} name={s.name} url={s.url} />)}</p>
          </div>
        ) : qc ? (
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {Object.entries(getQuickCommerce().metric_labels as Record<string, string>).map(([k, label]) => {
              const m = qc[k];
              return <li key={k} className="flex justify-between gap-2 border-b border-line py-1"><span className="text-xs text-muted">{label}</span>{m?.value !== null && m?.value !== undefined ? <span className="text-right"><span className="num">{fmtNum(m.value)}</span> <span className="text-[11px] text-muted">{m.unit} · {m.period}</span> <SourceLink name="src" url={m.source_url} /></span> : <span className="text-[11px] italic text-faint">{m?.status === "not_disclosed" ? "Not disclosed" : "Not yet collected"}</span>}</li>;
            })}
          </ul>
        ) : (
          <p><NotCollected>Not yet collected. {c.ir_url ? "Add the latest quarter from the investor-relations page." : "Unlisted or not a company that publishes quarterly results – add disclosed figures if available."}</NotCollected></p>
        )}
      </Panel>

      <Panel title="Recent investments, expansion and news" subtitle="Stories in the newsroom that mention this company">
        {news.length ? <NewsFeed compact articles={news} sectors={sectors.map((s) => ({ id: s.id, name: s.name }))} companies={getCompanies().map((x) => ({ id: x.id, name: x.name }))} /> : <NotCollected>No stories mention this company yet.</NotCollected>}
      </Panel>
    </div>
  );
}
