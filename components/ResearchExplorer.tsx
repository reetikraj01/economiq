"use client";
// One search box across indicators, news, companies, sectors, GD topics and RBI decisions,
// plus an "evidence pack" you can copy into notes for a GD or interview.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Plus, X } from "lucide-react";

export interface Doc { kind: string; id: string; title: string; text: string; href: string; external?: boolean; fact?: string; source?: string; source_url?: string; date?: string }
const KINDS: Record<string, string> = { indicator: "Indicators", article: "News", company: "Companies", sector: "Sectors", gd: "GD topics", decision: "RBI decisions" };
const KEY = "economiq.evidence.v1";

export function ResearchExplorer({ docs }: { docs: Doc[] }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [pack, setPack] = useState<Doc[]>([]);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("q");
    if (p) setQ(p);
    try { setPack(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { /* ignore */ }
  }, []);
  const savePack = (p: Doc[]) => { setPack(p); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } };

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return docs
      .filter((d) => !kind || d.kind === kind)
      .map((d) => {
        const hay = `${d.title} ${d.text}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return null;
        const score = terms.reduce((n, t) => n + (d.title.toLowerCase().includes(t) ? 3 : 1), 0);
        return { d, score };
      })
      .filter(Boolean)
      .sort((a, b) => b!.score - a!.score)
      .map((x) => x!.d)
      .slice(0, 80);
  }, [docs, q, kind]);

  const md = pack.map((d) => `- **${d.title}**${d.fact ? ` – ${d.fact}` : ""}${d.source ? ` (Source: ${d.source}${d.date ? `, ${d.date}` : ""}${d.source_url ? ` – ${d.source_url}` : ""})` : ""}`).join("\n");
  const counts = Object.fromEntries(Object.keys(KINDS).map((k) => [k, results.filter((r) => r.kind === k).length]));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div>
        <div className="flex flex-wrap gap-2">
          <input id="rx-q" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. milk price, repo, rural, Blinkit, MSP" aria-label="Search everything" className="h-10 min-w-0 flex-1 rounded border border-line bg-panel px-3 text-ink placeholder:text-faint" />
          <select id="rx-kind" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type" className="h-10 rounded border border-line bg-panel px-2 text-ink"><option value="">All types</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        {q && <p className="mt-2 text-xs text-faint">{results.length} results · {Object.entries(counts).filter(([, n]) => n).map(([k, n]) => `${KINDS[k]} ${n}`).join(" · ")}</p>}
        {!q && <p className="mt-3 text-sm text-muted">Search all of ECONOMIQ at once. Add results to your evidence pack to build a sourced fact sheet for a GD or interview answer.</p>}
        <ul className="mt-3 space-y-2">
          {results.map((d) => {
            const inPack = pack.some((p) => p.kind === d.kind && p.id === d.id);
            return (
              <li key={`${d.kind}-${d.id}`} className="flex gap-3 rounded-lg border border-line bg-panel p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-accent">{KINDS[d.kind]}{d.date ? <span className="text-faint"> · {d.date}</span> : null}</p>
                  {d.external ? <a href={d.href} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:text-accent">{d.title}</a> : <Link href={d.href} className="font-medium text-ink hover:text-accent">{d.title}</Link>}
                  {d.fact && <p className="num text-sm text-ink/90">{d.fact}</p>}
                  <p className="line-clamp-2 text-xs text-muted">{d.text}</p>
                </div>
                <button onClick={() => savePack(inPack ? pack.filter((p) => !(p.kind === d.kind && p.id === d.id)) : [...pack, d])} className={`h-8 shrink-0 rounded border px-2 text-xs ${inPack ? "border-accent/50 text-accent" : "border-line text-muted hover:text-ink"}`} aria-label={inPack ? "Remove from evidence pack" : "Add to evidence pack"}>
                  {inPack ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit rounded-lg border border-line bg-panel p-4 lg:sticky lg:top-20" aria-label="Evidence pack">
        <h2 className="text-sm font-semibold">Evidence pack <span className="num text-faint">({pack.length})</span></h2>
        <p className="mt-1 text-xs text-muted">Kept in this browser. Copy as Markdown with sources.</p>
        <ul className="mt-3 space-y-1.5">
          {pack.map((d) => (
            <li key={`${d.kind}-${d.id}`} className="flex items-start gap-2 text-xs">
              <span className="min-w-0 flex-1 text-ink">{d.title}{d.fact && <span className="block text-muted">{d.fact}</span>}</span>
              <button onClick={() => savePack(pack.filter((p) => p !== d))} aria-label="Remove" className="text-faint hover:text-crit"><X className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
        {pack.length > 0 && (
          <div className="mt-3 flex gap-2">
            <button onClick={async () => { try { await navigator.clipboard.writeText(md); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setCopied(false); } }} className="inline-flex h-9 items-center gap-1.5 rounded bg-accent/15 px-3 text-sm text-accent hover:bg-accent/25">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy Markdown"}</button>
            <button onClick={() => savePack([])} className="h-9 rounded border border-line px-3 text-sm text-muted hover:text-ink">Clear</button>
          </div>
        )}
        {pack.length > 0 && <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-bg p-2 text-[11px] text-muted">{md}</pre>}
      </aside>
    </div>
  );
}
