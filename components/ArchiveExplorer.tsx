"use client";
// Every stored observation in one table, with filters and CSV export.
import { useMemo, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import type { Observation } from "@/lib/types";
import { fmtDate, fmtNum, STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/format";

type Row = Observation & { category: string };
const COLS = ["indicator_id", "indicator_name", "value", "unit", "reference_period", "period_start", "publication_date", "collection_timestamp", "source_name", "source_url", "source_tier", "frequency", "observation_status", "previous_value", "revision_status", "verification_status", "notes"] as const;

function toCsv(rows: Row[]) {
  const esc = (v: unknown) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [COLS.join(","), ...rows.map((r) => COLS.map((c) => esc(r[c])).join(","))].join("\n");
}

export function ArchiveExplorer({ rows, categories }: { rows: Row[]; categories: Record<string, string> }) {
  const [cat, setCat] = useState("");
  const [ind, setInd] = useState("");
  const [freq, setFreq] = useState("");
  const [ver, setVer] = useState("");
  const [from, setFrom] = useState("");
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(false);
  const indicators = useMemo(() => [...new Map(rows.filter((r) => !cat || r.category === cat).map((r) => [r.indicator_id, r.indicator_name])).entries()], [rows, cat]);
  const list = useMemo(() => rows
    .filter((r) => (!cat || r.category === cat) && (!ind || r.indicator_id === ind) && (!freq || r.frequency === freq) && (!ver || r.verification_status === ver) && (!from || r.period_start >= from) && (!q || `${r.indicator_name} ${r.reference_period} ${r.source_name} ${r.notes}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.period_start.localeCompare(a.period_start) || a.indicator_name.localeCompare(b.indicator_name)), [rows, cat, ind, freq, ver, from, q]);
  const csv = toCsv(list);
  const sel = "h-9 rounded border border-line bg-panel px-2 text-ink";

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <select id="ar-cat" value={cat} onChange={(e) => { setCat(e.target.value); setInd(""); }} aria-label="Category" className={sel}><option value="">All categories</option>{Object.entries(categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select id="ar-ind" value={ind} onChange={(e) => setInd(e.target.value)} aria-label="Indicator" className={sel}><option value="">All indicators</option>{indicators.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select id="ar-freq" value={freq} onChange={(e) => setFreq(e.target.value)} aria-label="Frequency" className={sel}><option value="">Any frequency</option>{["daily", "weekly", "fortnightly", "monthly", "quarterly", "seasonal", "annual", "per-policy"].map((f) => <option key={f} value={f}>{f}</option>)}</select>
        <select id="ar-ver" value={ver} onChange={(e) => setVer(e.target.value)} aria-label="Verification" className={sel}><option value="">Any verification</option>{Object.entries(VERIFICATION_LABEL).slice(0, 6).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input id="ar-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Period from" className={sel} />
        <input id="ar-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search observations" className={`${sel} placeholder:text-faint`} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-faint">{list.length} of {rows.length} observations</span>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(csv); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setCopied(false); } }} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded border border-line px-2.5 text-ink hover:border-line-2">{copied ? <><Check className="h-3.5 w-3.5 text-good" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy CSV</>}</button>
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} download="economiq-observations.csv" className="inline-flex h-8 items-center gap-1.5 rounded border border-line px-2.5 text-ink hover:border-line-2"><Download className="h-3.5 w-3.5" />Download CSV</a>
      </div>
      <div className="scroll-x rounded-lg border border-line bg-panel">
        <table className="grid-table min-w-[1100px] text-xs">
          <thead><tr><th>Indicator</th><th>Period</th><th className="text-right">Value</th><th>Unit</th><th>Status</th><th>Revision</th><th>Published</th><th>Collected</th><th>Verification</th><th>Source</th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.observation_id}>
                <td className="text-ink">{r.indicator_name}</td>
                <td>{r.reference_period}</td>
                <td className="num text-right text-ink">{fmtNum(r.value, r.unit)}</td>
                <td className="text-muted">{r.unit}</td>
                <td>{STATUS_LABEL[r.observation_status] ?? r.observation_status}</td>
                <td>{r.revision_status === "revision" ? <span className="text-warn">Revision of {r.previous_value}</span> : "Original"}</td>
                <td>{fmtDate(r.publication_date)}</td>
                <td className="text-muted">{fmtDate(r.collection_timestamp)}</td>
                <td className="text-muted">{VERIFICATION_LABEL[r.verification_status] ?? r.verification_status}</td>
                <td><a href={r.source_url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{r.source_name}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
