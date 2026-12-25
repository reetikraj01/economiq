// Server components for showing indicators: snapshot tiles, compact rows, bar lists.
import Link from "next/link";
import type { IndicatorSummary } from "@/lib/types";
import { fmtChange, fmtDate, fmtNum, shortUnit } from "@/lib/format";
import { NotCollected, SourceLink, StatusBadge } from "./ui";

/** Snapshot tile. Links to the indicator's explainer page unless another href is given. */
export function StatTile({ s, label, href }: { s: IndicatorSummary; label?: string; href?: string }) {
  const target = href ?? `/indicators/${s.indicator.indicator_id}/`;
  const l = s.latest;
  const unit = s.indicator.unit;
  const yoyMode = s.indicator.compare === "yoy" && s.yoyChange !== null;
  const chg = fmtChange(yoyMode ? s.yoyChange : s.change, unit);
  const vs = yoyMode ? s.yearAgo?.reference_period : s.previous?.reference_period;
  const inner = (
    <div className="flex h-full flex-col rounded-lg border border-line bg-panel p-3 transition-colors hover:border-line-2">
      <p className="text-xs text-muted">{label ?? s.indicator.short ?? s.indicator.indicator_name}</p>
      {l ? (
        <>
          <p className="mt-1.5 text-[22px] font-semibold leading-none text-ink">
            <span className="num">{fmtNum(l.value, unit, s.indicator.decimals)}</span>
            <span className="ml-1 text-xs font-normal text-muted">{shortUnit(unit)}</span>
          </p>
          <p className="mt-1.5 text-[11px] text-muted">{l.reference_period}</p>
          {l.observation_status !== "final" && <p className="mt-1"><StatusBadge status={l.observation_status} /></p>}
          <p className="mt-auto pt-2 text-[11px] text-faint">
            {chg ? <><span className="num text-muted">{chg}</span> vs {vs}</> : "No earlier value stored"}
          </p>
          <p className="text-[11px] text-faint">Published {fmtDate(l.publication_date)}</p>
        </>
      ) : (
        <div className="mt-3"><NotCollected /></div>
      )}
      <p className="mt-2 border-t border-line pt-1.5 text-[11px] text-accent">What it means →</p>
    </div>
  );
  return <Link href={target} className="group block h-full" aria-label={`${label ?? s.indicator.indicator_name}: what it means`}>{inner}</Link>;
}

export function IndicatorLine({ s }: { s: IndicatorSummary }) {
  const l = s.latest;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line py-2 last:border-0">
      <div className="min-w-0">
        <Link href={`/indicators/${s.indicator.indicator_id}/`} className="text-sm text-ink hover:text-accent hover:underline">{s.indicator.indicator_name}</Link>
        {l ? <p className="text-[11px] text-faint">{l.reference_period} · <SourceLink name={l.source_name} url={l.source_url} /></p> : null}
      </div>
      <div className="text-right">
        {l ? (
          <>
            <span className="num text-base text-ink">{fmtNum(l.value, s.indicator.unit, s.indicator.decimals)}</span>
            <span className="ml-1 text-xs text-muted">{shortUnit(s.indicator.unit)}</span>
            {s.change !== null && <span className="num ml-2 text-xs text-faint">{fmtChange(s.change, s.indicator.unit)}</span>}
          </>
        ) : <NotCollected />}
      </div>
    </div>
  );
}

export function BarList({ rows, unit = "", note }: { rows: { label: string; value: number; display?: string; sub?: string }[]; unit?: string; note?: string }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  return (
    <div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <span className="truncate text-muted" title={r.label}>{r.label}</span>
            <span className="h-2.5 rounded-r bg-panel-2" aria-hidden>
              <span className="block h-full rounded-r bg-s1" style={{ width: `${(Math.abs(r.value) / max) * 100}%` }} />
            </span>
            <span className="num text-right text-ink">{r.display ?? `${fmtNum(r.value)}${unit}`}{r.sub && <span className="ml-1 text-[11px] text-faint">{r.sub}</span>}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-3 text-[11px] text-faint">{note}</p>}
    </div>
  );
}
