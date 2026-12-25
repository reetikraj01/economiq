import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getExplainers, getRegistry, getSummaries } from "@/lib/data";
import { INDICATOR_CATEGORY_LABELS, valueWithUnit } from "@/lib/format";
import { Badge, PageHeader, Panel } from "@/components/ui";

export const metadata: Metadata = { title: "Indicator explainers" };

// Suggested reading order for someone new to macro data: the problem (prices), the policy
// response, growth and jobs, money and government, the external side, then the farm economy.
const CHAPTERS: { title: string; note: string; ids: string[] }[] = [
  { title: "1 · Prices", note: "The problem RBI is fighting right now", ids: ["cpi_combined_yoy", "cpi_rural_yoy", "cpi_urban_yoy", "cfpi_combined_yoy", "wpi_headline_yoy"] },
  { title: "2 · The policy response", note: "How RBI changes the cost and supply of money", ids: ["repo_rate", "sdf_rate", "msf_rate", "crr"] },
  { title: "3 · Growth and jobs", note: "How fast the economy is growing, and for whom", ids: ["gdp_real_growth", "iip_growth", "pmi_manufacturing", "plfs_ur_cws"] },
  { title: "4 · Money and government", note: "Bank lending and the government's budget", ids: ["bank_credit_growth", "fiscal_deficit_pct_be"] },
  { title: "5 · India and the world", note: "The rupee and the reserves behind it", ids: ["inr_usd", "forex_reserves"] },
  { title: "6 · The farm economy", note: "Rain, harvests and farm prices", ids: ["monsoon_rainfall_lpa", "kharif_foodgrain_1ae", "wheat_msp"] },
];

const IDEAS: [string, string][] = [
  ["Year-on-year (YoY)", "Most numbers compare a month or quarter with the same period a year earlier. CPI inflation of 6.17% means prices are 6.17% higher than in November 2025 — not that they rose 6.17% last month."],
  ["Basis points and percentage points", "100 basis points (bp) = 1 percentage point (pp). A repo move from 5.50% to 6.00% is +50 bp. CPI going from 6.09% to 6.17% is +0.08 pp — not +0.08%."],
  ["Real versus nominal", "Nominal is in today's rupees; real removes inflation. A 7.2% fixed deposit with 6.17% inflation earns only about 1% in real terms."],
  ["Provisional, revised, estimate", "First releases are often revised. Every number here carries a status label, and every impact in an explainer is marked 'Already visible' or 'Expected'."],
];

export default function IndicatorsHub() {
  const reg = getRegistry();
  const sums = getSummaries();
  const ex = getExplainers();
  const fullCount = [...ex.values()].filter((e) => e.depth === "full").length;
  const cats = [...new Set(reg.map((r) => r.category))];

  return (
    <div className="space-y-5">
      <PageHeader title="Indicator explainers" finding="What each number means — and what it is doing to India's economy right now.">
        {fullCount} key indicators have full explainers: definition, what the current level means, impact on the economy as a whole and on rural and urban India, evidence with sources, a worked rupee example and GD-ready lines. The other {reg.length - fullCount} have a definition and a guide to reading them. You can also open any of these by clicking a tile or an indicator name anywhere in the dashboard.
      </PageHeader>

      <Panel title="Four ideas that unlock every number">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {IDEAS.map(([t, d]) => (
            <div key={t} className="rounded-md border border-line bg-panel-2/40 p-3">
              <p className="text-sm font-medium text-ink">{t}</p>
              <p className="mt-1 text-xs text-muted">{d}</p>
            </div>
          ))}
        </div>
      </Panel>

      <section aria-labelledby="path-h" className="space-y-4">
        <div>
          <h2 id="path-h" className="text-base font-semibold text-ink">Suggested path: the 20 full explainers</h2>
          <p className="text-xs text-muted">Read in this order if you are new to macro data — each chapter builds on the one before.</p>
        </div>
        {CHAPTERS.map((c) => (
          <div key={c.title}>
            <p className="mb-2 text-xs"><span className="font-semibold text-accent">{c.title}</span> <span className="text-faint">· {c.note}</span></p>
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {c.ids.map((id) => {
                const s = sums.get(id)!;
                const e = ex.get(id);
                const l = s.latest;
                return (
                  <Link key={id} href={`/indicators/${id}/`} className="group flex flex-col rounded-lg border border-line bg-panel p-3 hover:border-line-2">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium text-ink group-hover:text-accent">{s.indicator.indicator_name}</span>
                      {l && <span className="num shrink-0 text-sm text-ink">{valueWithUnit(l.value, s.indicator.unit, s.indicator.decimals)}</span>}
                    </span>
                    {l && <span className="text-[11px] text-faint">{l.reference_period}</span>}
                    {e?.reading && <span className="mt-1.5 line-clamp-2 text-xs text-muted">{e.reading.headline}</span>}
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[11px] text-accent">Definition · impact · evidence <ArrowRight className="h-3 w-3" aria-hidden /></span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="all-h">
        <h2 id="all-h" className="mb-2 text-base font-semibold text-ink">All {reg.length} indicators</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {cats.map((cat) => (
            <Panel key={cat} title={(INDICATOR_CATEGORY_LABELS[cat] ?? cat).replace(/^[A-F] · /, "")}>
              <ul className="divide-y divide-line">
                {reg.filter((r) => r.category === cat).map((r) => {
                  const s = sums.get(r.indicator_id)!;
                  const e = ex.get(r.indicator_id);
                  return (
                    <li key={r.indicator_id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
                      <Link href={`/indicators/${r.indicator_id}/`} className="text-sm text-ink hover:text-accent hover:underline">{r.indicator_name}</Link>
                      <span className="flex items-center gap-2">
                        {s.latest ? <span className="num text-xs text-muted">{valueWithUnit(s.latest.value, r.unit, r.decimals)}</span> : <span className="text-[11px] italic text-faint">not yet collected</span>}
                        {e?.depth === "full" ? <Badge tone="good">Full</Badge> : <Badge>Definition</Badge>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      </section>
    </div>
  );
}
