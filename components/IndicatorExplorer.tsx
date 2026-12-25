"use client";
// Indicator table with frequency filters, search and expandable rows
// (trend chart, interpretation, notes, full stored history incl. revisions).
import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, GraduationCap } from "lucide-react";
import type { IndicatorSummary } from "@/lib/types";
import { fmtChange, fmtDate, fmtNum, INDICATOR_CATEGORY_LABELS, STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/format";
import { TrendChart } from "./TrendChart";
import { toSeries } from "@/lib/chart";

const FREQS = [
  ["all", "All"], ["daily", "Daily"], ["weekly", "Weekly"], ["fortnightly", "Fortnightly"], ["monthly", "Monthly"], ["quarterly", "Quarterly"], ["seasonal", "Seasonal / annual"], ["per-policy", "Per policy"],
] as const;

export function IndicatorExplorer({ items, categories }: { items: IndicatorSummary[]; categories: string[] }) {
  const [freq, setFreq] = useState<string>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [onlyData, setOnlyData] = useState(false);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && items.some((i) => i.indicator.indicator_id === id)) {
      setOpen(new Set([id]));
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 50);
    }
  }, [items]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter((s) => {
      const f = s.indicator.frequency;
      const fOk = freq === "all" || f === freq || (freq === "seasonal" && (f === "seasonal" || f === "annual"));
      const qOk = !t || `${s.indicator.indicator_name} ${s.indicator.category} ${s.indicator.indicator_id}`.toLowerCase().includes(t);
      return fOk && qOk && (!onlyData || s.latest);
    });
  }, [items, freq, q, onlyData]);

  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Frequency" className="flex flex-wrap gap-1">
          {FREQS.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={freq === k} onClick={() => setFreq(k)}
              className={`rounded border px-2.5 py-1 text-xs ${freq === k ? "border-accent/60 bg-accent/10 text-accent" : "border-line text-muted hover:text-ink"}`}>{label}</button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1.5 text-xs text-muted"><input id="only-data" type="checkbox" checked={onlyData} onChange={(e) => setOnlyData(e.target.checked)} /> With data only</label>
        <input id="indicator-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter indicators" aria-label="Filter indicators"
          className="h-8 w-full rounded border border-line bg-panel px-2 text-ink placeholder:text-faint sm:w-56" />
      </div>

      {categories.map((cat) => {
        const rows = shown.filter((s) => s.indicator.category === cat);
        if (!rows.length) return null;
        return (
          <section key={cat} className="mb-5 rounded-lg border border-line bg-panel" aria-labelledby={`h-${cat}`}>
            <h2 id={`h-${cat}`} className="border-b border-line px-4 py-2.5 text-sm font-semibold text-ink">{INDICATOR_CATEGORY_LABELS[cat] ?? cat}</h2>
            <div className="scroll-x">
              <table className="grid-table min-w-[1000px] table-fixed text-sm">
                <colgroup><col className="w-8" /><col className="w-[24%]" /><col className="w-[8%]" /><col className="w-[8%]" /><col className="w-[13%]" /><col className="w-[9%]" /><col className="w-[12%]" /><col className="w-[7%]" /><col className="w-[7%]" /><col /></colgroup>
                <thead>
                  <tr><th className="w-8"></th><th>Indicator</th><th className="text-right">Latest</th><th>Unit</th><th>Reference period</th><th>Published</th><th className="text-right">Previous</th><th className="text-right">Change</th><th className="text-right">YoY change</th><th>Source</th></tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const id = s.indicator.indicator_id;
                    const l = s.latest;
                    const isOpen = open.has(id);
                    return (
                      <Fragment key={id}>
                        <tr id={id} className="cursor-pointer" onClick={() => toggle(id)}>
                          <td><button aria-expanded={isOpen} aria-label={`${isOpen ? "Hide" : "Show"} details for ${s.indicator.indicator_name}`} className="text-faint">{isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button></td>
                          <td className="text-ink">{s.indicator.indicator_name}<span className="ml-2 text-[11px] text-faint">{s.indicator.frequency}</span>
                            <Link href={`/indicators/${id}/`} onClick={(e) => e.stopPropagation()} className="ml-2 inline-flex items-center gap-0.5 text-[11px] text-accent hover:underline" aria-label={`What ${s.indicator.indicator_name} means`}><GraduationCap className="h-3 w-3" aria-hidden />explain</Link></td>
                          {l ? (
                            <>
                              <td className="num text-right text-ink">{fmtNum(l.value, s.indicator.unit, s.indicator.decimals)}</td>
                              <td className="text-xs text-muted">{s.indicator.unit}</td>
                              <td className="text-xs">{l.reference_period}{l.observation_status !== "final" && <span className="ml-1 text-[11px] text-warn">({STATUS_LABEL[l.observation_status]})</span>}</td>
                              <td className="text-xs text-muted">{fmtDate(l.publication_date)}</td>
                              <td className="num text-right text-xs text-muted">{s.previous ? `${fmtNum(s.previous.value, s.indicator.unit)} (${s.previous.reference_period})` : "—"}</td>
                              <td className="num text-right text-xs">{fmtChange(s.change, s.indicator.unit) ?? "—"}</td>
                              <td className="num text-right text-xs">{s.yearAgo ? <span title={`vs ${s.yearAgo.reference_period}: ${s.yearAgo.value}`}>{fmtChange(s.yoyChange, s.indicator.unit)}</span> : <span className="text-faint">n/a</span>}</td>
                              <td className="text-xs"><a href={l.source_url} onClick={(e) => e.stopPropagation()} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{l.source_name.split(" – ")[0].split(" reporting")[0]}</a></td>
                            </>
                          ) : (
                            <td colSpan={8} className="text-xs italic text-faint">Not yet collected – official source: <a href={s.indicator.official_source_url} onClick={(e) => e.stopPropagation()} target="_blank" rel="noopener noreferrer" className="not-italic text-accent hover:underline">{s.indicator.official_source_name}</a></td>
                          )}
                        </tr>
                        {isOpen && (
                          <tr>
                            <td></td>
                            <td colSpan={9} className="bg-bg/40">
                              <div className="grid gap-4 py-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                                <div>
                                  {s.series.length > 1 ? <TrendChart series={[toSeries(s)]} unit={s.indicator.unit} step={s.indicator.frequency === "per-policy"} band={s.indicator.target_band} height={200} /> : <p className="text-xs text-faint">Only one observation stored – a trend appears once more periods are added.</p>}
                                </div>
                                <div className="space-y-2 text-xs">
                                  <p><span className="font-semibold text-accent">Interpretation · </span><span className="text-ink/90">{s.indicator.interpretation}</span></p>
                                  <p><Link href={`/indicators/${id}/`} className="font-medium text-accent hover:underline">What this means for the economy, rural and urban India →</Link></p>
                                  {l?.notes && <p className="text-muted"><span className="font-semibold text-ink">Notes · </span>{l.notes}</p>}
                                  {l && <p className="text-muted">Verification: {VERIFICATION_LABEL[l.verification_status] ?? l.verification_status} · Tier {l.source_tier} · collected {fmtDate(l.collection_timestamp)}</p>}
                                  <p className="text-muted">Official source for updates: <a className="text-accent hover:underline" href={s.indicator.official_source_url} target="_blank" rel="noopener noreferrer">{s.indicator.official_source_name}</a></p>
                                  {!s.yearAgo && l && <p className="text-faint">YoY change is shown only when a comparable value from about a year earlier is stored on the same basis.</p>}
                                </div>
                              </div>
                              {s.history.length > 0 && (
                                <details className="mt-2">
                                  <summary className="text-xs text-accent">All stored observations ({s.history.length}){s.history.length > s.series.length ? " – includes revisions" : ""}</summary>
                                  <div className="scroll-x mt-2">
                                    <table className="grid-table text-xs">
                                      <thead><tr><th>Period</th><th className="text-right">Value</th><th>Status</th><th>Revision</th><th>Published</th><th>Source</th></tr></thead>
                                      <tbody>
                                        {[...s.history].reverse().map((o) => (
                                          <tr key={o.observation_id}><td>{o.reference_period}</td><td className="num text-right">{fmtNum(o.value, o.unit)}</td><td>{STATUS_LABEL[o.observation_status] ?? o.observation_status}</td><td>{o.revision_status === "revision" ? `Revised from ${o.previous_value}` : "Original"}</td><td>{fmtDate(o.publication_date)}</td><td><a href={o.source_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{o.source_name}</a></td></tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </details>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      {!shown.length && <p className="rounded-lg border border-line bg-panel p-6 text-center text-sm text-muted">No indicators match these filters.</p>}
    </div>
  );
}
