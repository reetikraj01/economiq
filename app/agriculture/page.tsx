import type { Metadata } from "next";
import { getArticles, getCompanies, getDairy, getMsp, getSectors, getSummary } from "@/lib/data";
import { fmtDate, fmtNum } from "@/lib/format";
import { StatTile, BarList } from "@/components/indicators";
import { NewsFeed } from "@/components/NewsFeed";
import { Badge, Callout, PageHeader, Panel, SourceLink } from "@/components/ui";

export const metadata: Metadata = { title: "Agriculture & Agribusiness" };

const COVERAGE: [string, [string, string | null][]][] = [
  ["Agricultural macroeconomics", [["Agriculture & allied GVA", "gva_agriculture_growth"], ["Agricultural growth", "gva_agriculture_growth"], ["Rural income", null], ["Farm employment (rural unemployment proxy)", "plfs_ur_rural_cws"]]],
  ["Agricultural production", [["Foodgrain production", "kharif_foodgrain_1ae"], ["Rice", "kharif_rice_1ae"], ["Wheat (rabi)", null], ["Pulses", null], ["Oilseeds (soybean)", "kharif_soybean_1ae"], ["Cotton", null], ["Sugarcane", "kharif_sugarcane_1ae"], ["Horticulture", null]]],
  ["Agricultural markets", [["MSP", "wheat_msp"], ["Procurement (wheat RMS 2026-27)", "msp"], ["Commodity prices", null], ["Foodgrain stocks", null], ["Exports & imports", null], ["Market arrivals", null]]],
  ["Agricultural inputs", [["Fertilisers", null], ["Pesticides", null], ["Seeds", null], ["Farm machinery", null], ["Irrigation", null], ["Agricultural credit", null]]],
  ["Agricultural business", [["Dairy", "dairy"], ["Poultry", null], ["Animal husbandry", null], ["Fisheries", null], ["Food processing", "news"], ["Cold chains", null], ["Warehousing", null], ["FPOs", null], ["Cooperatives", "dairy"], ["Agri-tech", null], ["Rural finance", "news"]]],
];

export default function Agriculture() {
  const msp = getMsp();
  const dairy = getDairy();
  const articles = getArticles();
  const mon = getSummary("monsoon_rainfall_lpa");
  const fg = getSummary("kharif_foodgrain_1ae");
  const crops = ["kharif_foodgrain_1ae", "kharif_rice_1ae", "kharif_sugarcane_1ae", "kharif_soybean_1ae"].map(getSummary);
  const target = getSummary("foodgrain_target");
  const total = getSummary("foodgrain_total_estimate");
  const fgChange = fg.latest && fg.previous ? ((fg.latest.value - fg.previous.value) / fg.previous.value) * 100 : null;

  return (
    <div className="space-y-5">
      <PageHeader title="Agriculture & Agribusiness" finding={<>An El Niño year: the monsoon delivered <span className="num">{mon.latest?.value}%</span> of normal rain and kharif foodgrain is first estimated at <span className="num">{fg.latest?.value}</span> MT (<span className="num">{fgChange?.toFixed(1)}%</span> vs last year’s first estimate).</>} />

      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {["gva_agriculture_growth", "kharif_foodgrain_1ae", "monsoon_rainfall_lpa", "cfpi_combined_yoy", "wpi_primary_yoy", "plfs_ur_rural_cws"].map((id) => <StatTile key={id} s={getSummary(id)} />)}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Kharif production – first advance estimates" subtitle="Same-stage comparison (1st AE vs 1st AE), million tonnes · Ministry of Agriculture">
          <div className="scroll-x">
            <table className="grid-table min-w-[560px] text-sm">
              <thead><tr><th>Crop</th><th className="text-right">2025-26</th><th className="text-right">2026-27</th><th className="text-right">Change</th><th>Source</th></tr></thead>
              <tbody>
                {crops.map((s) => {
                  const ch = s.latest && s.previous ? ((s.latest.value - s.previous.value) / s.previous.value) * 100 : null;
                  return (
                    <tr key={s.indicator.indicator_id}>
                      <td>{s.indicator.indicator_name.replace(" (First Advance Estimate)", "").replace(" production", "")}</td>
                      <td className="num text-right text-muted">{fmtNum(s.previous?.value)}</td>
                      <td className="num text-right text-ink">{fmtNum(s.latest?.value)}</td>
                      <td className="num text-right">{ch === null ? "—" : `${ch > 0 ? "+" : "−"}${Math.abs(ch).toFixed(1)}%`}</td>
                      <td><SourceLink name={s.latest!.source_name.split(" reporting")[0]} url={s.latest!.source_url} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 space-y-1 text-xs text-muted">
            <p>Kharif target: 196.21 MT · full-year 2026-27 target cut to <span className="num">{target.latest?.value}</span> MT ({fmtDate(target.latest?.publication_date)}) · <SourceLink name="ThePrint (PTI)" url={target.latest?.source_url} /></p>
            <p>2025-26 total foodgrain (3rd AE): <span className="num">{total.latest?.value}</span> MT, a record · <SourceLink name="APEDA / USDA GAIN" url={total.latest?.source_url} /></p>
            <p className="text-warn">Data-quality note: 2025-26 rice 1st AE is 124.75 MT in one report and 124.504 MT in another.</p>
          </div>
        </Panel>

        <Panel title="Monsoon and rainfall monitor" subtitle="Southwest monsoon 2026, % of long-period average (LPA)">
          <BarList rows={mon.series.map((o) => ({ label: o.observation_status === "projection" ? o.reference_period.replace("SW monsoon 2026 – IMD forecast ", "IMD forecast ") : "Actual, Jun–Sep", value: o.value, display: `${o.value}%`, sub: o.observation_status === "projection" ? "forecast" : "actual" }))} />
          <p className="mt-3 text-xs text-muted">IMD categories: normal 96–104% · below normal 90–95% · deficient &lt;90%. The 2026 season ended deficient. East and northeast India recorded their lowest monsoon rainfall since 1901.</p>
          <Callout tone="warn" title="Under development">Weekly and district-level rainfall, reservoir storage and rabi sowing progress are not yet collected. Add them from IMD and the Central Water Commission through the data inbox.</Callout>
        </Panel>
      </div>

      <Panel title={msp.title} subtitle={`₹ per quintal · approved ${fmtDate(msp.approved_on)}`} right={<SourceLink name="PIB" url={msp.source_url} />}>
        <div className="scroll-x">
          <table className="grid-table min-w-[620px] text-sm">
            <thead><tr><th>Crop</th><th className="text-right">MSP 2027-28</th><th className="text-right">Cost of production</th><th className="text-right">Margin over cost</th><th className="text-right">MSP 2026-27</th><th className="text-right">Increase</th></tr></thead>
            <tbody>
              {msp.rows.map((r: any) => (
                <tr key={r.crop}><td>{r.crop}</td><td className="num text-right text-ink">{fmtNum(r.msp)}</td><td className="num text-right">{fmtNum(r.cost)}</td><td className="num text-right">{r.margin_pct}%</td><td className="num text-right text-muted">{fmtNum(r.msp_prev)}</td><td className="num text-right">+{fmtNum(r.increase)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">{msp.notes} Wheat procured in RMS 2026-27: 357.57 LMT (₹92,432.51 crore, 34 lakh+ farmers).</p>
      </Panel>

      <Panel title="Dairy and cooperatives" subtitle="Price actions on the consumer and the farmer side">
        <ol className="space-y-2">
          {dairy.events.map((e: any, i: number) => (
            <li key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 text-sm">
              <span className="num text-xs text-muted">{fmtDate(e.date)}</span>
              <div>
                <p className="text-ink">{e.actor}: {e.action} <Badge tone={e.side === "farmer" ? "good" : e.side === "analysis" ? "accent" : "neutral"}>{e.side}</Badge></p>
                <SourceLink name={e.source_name} url={e.source_url} />
              </div>
            </li>
          ))}
        </ol>
        {dairy.facts.map((f: any) => <p key={f.text} className="mt-3 text-xs text-muted">{f.text} <SourceLink name={f.source_name} url={f.source_url} /></p>)}
      </Panel>

      <Panel title="Coverage map" subtitle="What this module tracks, and what still needs data">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COVERAGE.map(([group, items]) => (
            <div key={group}>
              <h3 className="mb-1.5 text-xs font-semibold text-ink">{group}</h3>
              <ul className="space-y-1">
                {items.map(([label, key]) => (
                  <li key={label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted">{label}</span>
                    {key === "news" ? <Badge tone="accent">news only</Badge> : key ? <Badge tone="good">collected</Badge> : <Badge>not yet collected</Badge>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Agriculture and dairy news">
        <NewsFeed compact articles={articles.filter((a) => a.related_sectors.some((s) => ["agri", "dairy", "food_processing"].includes(s)))} sectors={getSectors().sectors.map((s) => ({ id: s.id, name: s.name }))} companies={getCompanies().map((c) => ({ id: c.id, name: c.name }))} />
      </Panel>
    </div>
  );
}
