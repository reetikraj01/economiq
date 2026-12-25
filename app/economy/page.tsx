import type { Metadata } from "next";
import { getRegistry, getSummaries, getSummary } from "@/lib/data";
import { IndicatorExplorer } from "@/components/IndicatorExplorer";
import { TrendChart } from "@/components/TrendChart";
import { toSeries, monthLabel, SERIES_COLORS } from "@/lib/chart";
import { PageHeader, Panel, SourceLink } from "@/components/ui";

export const metadata: Metadata = { title: "Indian Economy" };

export default function Economy() {
  const reg = getRegistry();
  const sums = getSummaries();
  const cats = ["national_income", "inflation", "industry", "employment", "fiscal", "external"];
  const items = reg.filter((r) => cats.includes(r.category)).map((r) => sums.get(r.indicator_id)!);
  const withData = items.filter((s) => s.latest).length;
  const gdp = getSummary("gdp_real_growth"), gva = getSummary("gva_real_growth");
  const iip = getSummary("iip_growth"), pmi = getSummary("pmi_manufacturing");
  const fx = getSummary("inr_usd"), res = getSummary("forex_reserves");

  return (
    <div className="space-y-5">
      <PageHeader title="Indian Economy" finding={<>Growth is strong (<span className="num">{gdp.latest?.value}%</span> real GDP, {gdp.latest?.reference_period}) while the external side weakens: rupee at <span className="num">{fx.latest?.value}</span>/US$ and reserves <span className="num">{res.latest?.value.toFixed(1)}</span> bn.</>}>
        {withData} of {items.length} tracked macro indicators have sourced observations. Click any row for its trend and full history, or “explain” for what it means for the economy, rural and urban India. Rows marked “Not yet collected” link to the official source to add them.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title="GDP and GVA growth" subtitle="% YoY, constant 2022-23 prices · NSO">
          <TrendChart series={[toSeries(gdp, SERIES_COLORS[0], "Real GDP", (p, r) => r.split(" (")[0]), toSeries(gva, SERIES_COLORS[1], "Real GVA", (p, r) => r.split(" (")[0])]} unit="% YoY" height={200} />
          <p className="mt-2 text-[11px] text-faint">Q3–Q4 FY26 are not yet collected – the gap on the time axis is real.</p>
          <SourceLink name={gdp.latest!.source_name} url={gdp.latest!.source_url} />
        </Panel>
        <Panel title="Industrial production growth" subtitle="% YoY, base 2022-23 · NSO">
          <TrendChart series={[toSeries(iip, SERIES_COLORS[0], "IIP", (p) => monthLabel(p))]} unit="% YoY" height={200} />
          <p className="mt-2 text-[11px] text-faint">Oct 2026 is flattered by a low base (Oct 2025 contracted) and festival timing.</p>
        </Panel>
        <Panel title="Manufacturing PMI" subtitle="Index, 50 = no change · HSBC / S&P Global">
          <TrendChart series={[toSeries(pmi, SERIES_COLORS[0], "Manufacturing PMI", (p) => monthLabel(p))]} unit="index" refLine={{ y: 50, label: "50 = no change" }} yDomain={[48, 62]} yTicks={[50, 54, 58, 62]} height={200} />
          <p className="mt-2 text-[11px] text-faint">Private survey: measures breadth of expansion, not its size.</p>
        </Panel>
      </div>

      <IndicatorExplorer items={items} categories={cats} />
    </div>
  );
}
