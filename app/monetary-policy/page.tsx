import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getDecisions, getSummary } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { StatTile, IndicatorLine } from "@/components/indicators";
import { TrendChart } from "@/components/TrendChart";
import { toSeries, monthLabel, SERIES_COLORS } from "@/lib/chart";
import { Badge, Callout, PageHeader, Panel, SourceLink, VerificationBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Inflation & Monetary Policy" };

const STEPS = [
  ["Policy repo rate", "RBI changes the rate at which it lends overnight to banks."],
  ["Market rates", "Call money, T-bill and G-sec yields adjust within days."],
  ["Bank rates", "Repo-linked (EBLR) loans reset at the next reset date; MCLR loans and deposit rates move over months."],
  ["Borrowing costs", "EMIs, working-capital and bond-market costs for households and firms change."],
  ["Consumption & investment", "Higher costs delay big-ticket purchases and leveraged capex; savers earn more."],
  ["Aggregate demand", "Total spending slows (or speeds up after a cut)."],
  ["Growth & inflation", "Demand-driven inflation eases over roughly 2–4 quarters; the rupee channel also matters."],
];

export default function Monetary() {
  const { decisions, note } = getDecisions();
  const last = decisions[0];
  const repo = getSummary("repo_rate"), sdf = getSummary("sdf_rate"), msf = getSummary("msf_rate");
  const cpi = getSummary("cpi_combined_yoy"), rural = getSummary("cpi_rural_yoy"), urban = getSummary("cpi_urban_yoy");
  const polLabel = (_p: string, r: string) => r.replace(" policy", "");

  return (
    <div className="space-y-5">
      <PageHeader title="Inflation & Monetary Policy" finding={<>RBI raised the repo rate to <span className="num">{last.repo_after.toFixed(2)}%</span> on {fmtDate(last.announcement_date)} (<span className="num">+{last.change_bps} bp</span>), its second hike in a row, as CPI inflation reached <span className="num">{cpi.latest?.value}%</span>.</>}>
        Stance: {last.stance}. Vote: {last.vote}. Next MPC meeting: {last.next_meeting ?? "see RBI calendar"}.
      </PageHeader>

      <section aria-label="Policy rates" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {["repo_rate", "sdf_rate", "msf_rate", "bank_rate", "crr", "slr"].map((id) => <StatTile key={id} s={getSummary(id)} />)}
      </section>

      <Callout title="Announced policy rates are not the rates borrowers pay">
        The repo rate is RBI’s signal. A home-loan or MSME rate = the bank’s benchmark (repo-linked EBLR, MCLR or T-bill) plus a spread that depends on the borrower’s risk. Repo-linked loans change at their next reset date; MCLR-linked loans adjust more slowly; fixed-rate loans don’t change until refinanced.
      </Callout>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Policy corridor, 2025–2026" subtitle="Repo rate with SDF (floor) and MSF (ceiling), % · by announcement">
          <TrendChart series={[toSeries(msf, SERIES_COLORS[1], "MSF (ceiling)", polLabel), toSeries(repo, SERIES_COLORS[0], "Repo rate", polLabel), toSeries(sdf, SERIES_COLORS[2], "SDF (floor)", polLabel)]} unit="%" step height={240} yDomain={[4.75, 6.75]} yTicks={[5, 5.5, 6, 6.5]} />
          <p className="mt-2 text-[11px] text-faint">Points are policy announcements on a time axis. Feb and Apr 2025 are compiled entries flagged for checking against RBI statements.</p>
        </Panel>
        <Panel title="CPI inflation vs RBI’s tolerance band" subtitle="% YoY, new 2024=100 series · shaded = 2–6% band, dashed = 4% target">
          <TrendChart series={[toSeries(cpi, SERIES_COLORS[0], "Combined", (p) => monthLabel(p)), toSeries(rural, SERIES_COLORS[1], "Rural", (p) => monthLabel(p)), toSeries(urban, SERIES_COLORS[2], "Urban", (p) => monthLabel(p))]} unit="% YoY" band={[2, 6]} refLine={{ y: 4, label: "4% target" }} height={240} />
          <SourceLink name={cpi.latest!.source_name} url={cpi.latest!.source_url} className="mt-2" />
        </Panel>
      </div>

      <Panel title="Monetary policy history" subtitle={`Click a meeting for RBI’s reasoning, outlook and potential impact. ${note}`}>
        <div className="scroll-x">
          <div className="min-w-[820px] text-sm">
            <div className="grid grid-cols-[7rem_minmax(10rem,1.4fr)_4.5rem_4.5rem_5.5rem_minmax(9rem,1.4fr)_minmax(9rem,1fr)] gap-2 border-b border-line px-2.5 py-2 text-xs font-medium text-muted">
              <span>Announced</span><span>Meeting</span><span className="text-right">Before</span><span className="text-right">After</span><span className="text-right">Change</span><span>Stance</span><span>Vote</span>
            </div>
            {decisions.map((d) => (
              <details key={d.id} className="border-b border-line">
                <summary className="grid grid-cols-[7rem_minmax(10rem,1.4fr)_4.5rem_4.5rem_5.5rem_minmax(9rem,1.4fr)_minmax(9rem,1fr)] items-center gap-2 px-2.5 py-2 hover:bg-panel-2/40">
                  <span className="num text-xs">{fmtDate(d.announcement_date)}</span>
                  <span className="text-ink">{d.meeting}</span>
                  <span className="num text-right">{d.repo_before.toFixed(2)}%</span>
                  <span className="num text-right text-ink">{d.repo_after.toFixed(2)}%</span>
                  <span className="text-right"><Badge tone={d.change_bps > 0 ? "serious" : d.change_bps < 0 ? "good" : "neutral"}>{d.change_bps === 0 ? "Hold" : `${d.change_bps > 0 ? "+" : "−"}${Math.abs(d.change_bps)} bp`}</Badge></span>
                  <span className="text-xs text-muted">{d.stance}</span>
                  <span className="text-xs text-muted">{d.vote}</span>
                </summary>
                <div className="grid gap-3 border-t border-line bg-bg/40 px-3 py-3 text-xs md:grid-cols-2">
                  <p><span className="font-semibold text-accent">RBI’s stated reasoning (paraphrased) · </span>{d.reasoning}</p>
                  <div className="space-y-1">
                    <p><span className="font-semibold text-ink">Inflation outlook · </span>{d.inflation_outlook}</p>
                    <p><span className="font-semibold text-ink">Growth outlook · </span>{d.growth_outlook}</p>
                    <p className="text-muted">SDF {d.sdf_after.toFixed(2)}% · MSF {d.msf_after.toFixed(2)}%</p>
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <p className="text-[11px] uppercase tracking-wide text-faint">Potential impact – ECONOMIQ analysis, not RBI’s words</p>
                    <p><span className="font-semibold text-ink">Borrowers · </span>{d.impact_borrowers}</p>
                    <p><span className="font-semibold text-ink">Banks · </span>{d.impact_banks}</p>
                    <p><span className="font-semibold text-ink">Consumption & investment · </span>{d.impact_consumption_investment}</p>
                  </div>
                  <p className="flex flex-wrap items-center gap-2 md:col-span-2"><SourceLink name={d.source_name} url={d.source_url} /><VerificationBadge v={d.verification_status} /></p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="How monetary policy reaches the economy" subtitle="Transmission mechanism – each step takes time, and supply shocks (weather, oil) are only partly affected">
        <ol className="grid gap-2 md:grid-cols-7">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative rounded-md border border-line bg-panel-2/50 p-3">
              <p className="num text-[11px] text-faint">{i + 1}</p>
              <p className="text-sm font-medium text-ink">{t}</p>
              <p className="mt-1 text-xs text-muted">{d}</p>
              {i < STEPS.length - 1 && <ArrowRight className="absolute -right-2.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-accent md:block" aria-hidden />}
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Liquidity, credit and yields">
          {["bank_credit_growth", "bank_deposit_growth", "m3_growth", "gsec_10y_yield"].map((id) => <IndicatorLine key={id} s={getSummary(id)} />)}
          <p className="mt-2 text-[11px] text-faint">Credit growing faster than deposits means banks must raise deposit rates or borrow, which speeds up transmission of hikes.</p>
        </Panel>
        <Panel title="Inflation components">
          {["cfpi_combined_yoy", "cpi_rural_yoy", "cpi_urban_yoy", "cpi_core_yoy", "wpi_headline_yoy", "wpi_fuel_power_yoy", "wpi_manufactured_yoy"].map((id) => <IndicatorLine key={id} s={getSummary(id)} />)}
        </Panel>
      </div>
    </div>
  );
}
