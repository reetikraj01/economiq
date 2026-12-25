"use client";
// Searchable company database: filters, side-by-side comparison (up to 3) and a personal
// editable recruiter list kept in this browser, exportable as JSON for the repository.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Plus, Trash2, X } from "lucide-react";
import type { Company } from "@/lib/types";
import { fmtDate } from "@/lib/format";

type Opt = { id: string; name: string };
type MyCo = { id: string; name: string; sector: string; note: string; added: string };
const KEY = "economiq.companies.v1";

function load(): { added: MyCo[]; hidden: string[] } {
  try { const v = JSON.parse(localStorage.getItem(KEY) || ""); return { added: v.added || [], hidden: v.hidden || [] }; } catch { return { added: [], hidden: [] }; }
}
function save(v: { added: MyCo[]; hidden: string[] }) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable – keep in memory */ } }

export function CompanyExplorer({ companies, sectors, latestNews }: { companies: Company[]; sectors: Opt[]; latestNews: Record<string, string> }) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [rec, setRec] = useState("");
  const [recent, setRecent] = useState("any");
  const [cmp, setCmp] = useState<string[]>([]);
  const [mine, setMine] = useState<{ added: MyCo[]; hidden: string[] }>({ added: [], hidden: [] });
  const [showHidden, setShowHidden] = useState(false);
  const [form, setForm] = useState({ name: "", sector: "bfsi", note: "" });
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => { setMine(load()); setNow(Date.now()); }, []);
  const update = (v: typeof mine) => { setMine(v); save(v); };
  const sName = (id: string) => sectors.find((s) => s.id === id)?.name ?? id;

  const all: Company[] = useMemo(() => [
    ...companies,
    ...mine.added.map((m) => ({ id: m.id, name: m.name, aliases: [], sector: m.sector, listing: "—", ownership: "—", business_model: m.note || "Added by you", products: "", revenue_sources: "", market_position: "", competitors: [], challenges: "", regulatory_exposure: "", gd_themes: [], ir_url: null, recruitment: { status: "user_added" as const, note: "Added by you in this browser." }, latest_results: null, profile_basis: "" })),
  ], [companies, mine.added]);

  const list = all.filter((c) => {
    const t = q.trim().toLowerCase();
    if (t && !`${c.name} ${c.aliases.join(" ")} ${c.products} ${c.business_model}`.toLowerCase().includes(t)) return false;
    if (sector && c.sector !== sector) return false;
    if (rec && c.recruitment.status !== rec) return false;
    if (!showHidden && mine.hidden.includes(c.id)) return false;
    if (recent !== "any") {
      const d = latestNews[c.id];
      if (!d || now - Date.parse(d) > Number(recent) * 86400000) return false;
    }
    return true;
  });
  const chosen = cmp.map((id) => all.find((c) => c.id === id)).filter(Boolean) as Company[];
  const toggleCmp = (id: string) => setCmp((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  const exportJson = JSON.stringify({ add_to_companies_json: mine.added.map((m) => ({ id: m.id, name: m.name, aliases: [], sector: m.sector, business_model: m.note, recruitment: { status: "user_added", note: "Added by user – attach evidence of past recruitment if you have it." } })), remove_or_mark: mine.hidden }, null, 2);
  const sel = "h-9 rounded border border-line bg-panel px-2 text-ink";

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <input id="co-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company, brand or product" aria-label="Search companies" className={`${sel} placeholder:text-faint`} />
        <select id="co-sector" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector" className={sel}><option value="">All sectors</option>{sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select id="co-rec" value={rec} onChange={(e) => setRec(e.target.value)} aria-label="Recruitment history" className={sel}><option value="">Any recruitment history</option><option value="documented_2023_25">In TSU/IRMA recruiter brief</option><option value="not_in_brief">Not in brief (industry tracking)</option><option value="user_added">Added by me</option></select>
        <select id="co-recent" value={recent} onChange={(e) => setRecent(e.target.value)} aria-label="News date" className={sel}><option value="any">Any news date</option><option value="7">News in last 7 days</option><option value="30">News in last 30 days</option><option value="90">News in last 90 days</option></select>
      </div>

      {chosen.length > 0 && (
        <section className="rounded-lg border border-accent/40 bg-panel" aria-label="Comparison">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5"><h2 className="text-sm font-semibold">Compare ({chosen.length}/3)</h2><button onClick={() => setCmp([])} className="text-xs text-muted hover:text-ink">Clear</button></div>
          <div className="scroll-x">
            <table className="grid-table min-w-[720px] text-sm">
              <thead><tr><th className="w-40">Field</th>{chosen.map((c) => <th key={c.id}><Link href={`/companies/${c.id}/`} className="text-ink hover:text-accent">{c.name}</Link></th>)}</tr></thead>
              <tbody>
                {([["Sector", (c: Company) => sName(c.sector)], ["Listing", (c: Company) => c.listing], ["Ownership", (c: Company) => c.ownership], ["Business model", (c: Company) => c.business_model], ["Products", (c: Company) => c.products], ["Revenue sources", (c: Company) => c.revenue_sources], ["Market position", (c: Company) => c.market_position], ["Competitors", (c: Company) => c.competitors.join(", ")], ["Challenges", (c: Company) => c.challenges], ["Regulatory exposure", (c: Company) => c.regulatory_exposure], ["Recruitment status", (c: Company) => c.recruitment.status === "documented_2023_25" ? "In recruiter brief (2023–25)" : c.recruitment.status === "user_added" ? "Added by you" : "Not in brief"], ["Latest news", (c: Company) => (latestNews[c.id] ? fmtDate(latestNews[c.id]) : "—")]] as [string, (c: Company) => string][]).map(([label, fn]) => (
                  <tr key={label}><td className="text-xs text-muted">{label}</td>{chosen.map((c) => <td key={c.id} className="text-xs">{fn(c) || "—"}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2 text-[11px] text-faint">Financial results appear on each company page only where a disclosed figure has been collected.</p>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-faint">
        <span>{list.length} companies · tick up to 3 to compare</span>
        <label className="flex items-center gap-1.5"><input id="co-hidden" type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} /> Show companies I removed</label>
      </div>
      <div className="scroll-x rounded-lg border border-line bg-panel">
        <table className="grid-table min-w-[820px] text-sm">
          <thead><tr><th className="w-10">Compare</th><th>Company</th><th>Sector</th><th>Listing</th><th>Recruitment history</th><th>Latest news</th><th className="w-20">My list</th></tr></thead>
          <tbody>
            {list.map((c) => {
              const hidden = mine.hidden.includes(c.id);
              return (
                <tr key={c.id} className={hidden ? "opacity-50" : ""}>
                  <td><input id={`cmp-${c.id}`} type="checkbox" aria-label={`Compare ${c.name}`} checked={cmp.includes(c.id)} onChange={() => toggleCmp(c.id)} disabled={!cmp.includes(c.id) && cmp.length >= 3} /></td>
                  <td>{c.recruitment.status === "user_added" ? <span className="text-ink">{c.name}</span> : <Link href={`/companies/${c.id}/`} className="text-ink hover:text-accent">{c.name}</Link>}<span className="block max-w-md truncate text-[11px] text-faint">{c.business_model}</span></td>
                  <td className="text-xs text-muted">{sName(c.sector)}</td>
                  <td className="text-xs text-muted">{c.listing}</td>
                  <td className="text-xs">{c.recruitment.status === "documented_2023_25" ? <span className="text-good">In recruiter brief</span> : c.recruitment.status === "user_added" ? <span className="text-accent">Added by me</span> : <span className="text-faint">Not in brief</span>}</td>
                  <td className="text-xs text-muted">{latestNews[c.id] ? fmtDate(latestNews[c.id]) : "—"}</td>
                  <td>
                    {c.recruitment.status === "user_added" ? (
                      <button onClick={() => update({ ...mine, added: mine.added.filter((m) => m.id !== c.id) })} className="inline-flex items-center gap-1 text-xs text-crit" aria-label={`Delete ${c.name}`}><Trash2 className="h-3.5 w-3.5" />Delete</button>
                    ) : (
                      <button onClick={() => update({ ...mine, hidden: hidden ? mine.hidden.filter((x) => x !== c.id) : [...mine.hidden, c.id] })} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">{hidden ? <><Plus className="h-3.5 w-3.5" />Restore</> : <><X className="h-3.5 w-3.5" />Remove</>}</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="grid gap-4 rounded-lg border border-line bg-panel p-4 lg:grid-cols-2" aria-label="Edit my recruiter list">
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) return; const id = "my-" + form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); if (all.some((c) => c.id === id)) return; update({ ...mine, added: [...mine.added, { id, name: form.name.trim(), sector: form.sector, note: form.note.trim(), added: new Date().toISOString() }] }); setForm({ ...form, name: "", note: "" }); }}>
          <h2 className="text-sm font-semibold">Add a recruiter to my list</h2>
          <p className="text-xs text-muted">Saved only in this browser. Use “Export” to make it permanent in the repository.</p>
          <input id="add-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Company name" aria-label="Company name" className={`${sel} w-full placeholder:text-faint`} />
          <select id="add-sector" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} aria-label="Sector" className={`${sel} w-full`}>{sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <input id="add-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Note (e.g. role, source of the information)" aria-label="Note" className={`${sel} w-full placeholder:text-faint`} />
          <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded bg-accent/15 px-3 text-sm text-accent hover:bg-accent/25"><Plus className="h-4 w-4" />Add</button>
        </form>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Export my changes</h2>
          <p className="text-xs text-muted">Copy this and paste the entries into <code>data/companies/companies.json</code> on GitHub (pencil icon → edit → commit). Removed companies can be deleted there or kept for tracking.</p>
          <textarea readOnly value={exportJson} aria-label="Export JSON" className="h-40 w-full rounded border border-line bg-bg p-2 font-mono text-xs text-muted" />
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(exportJson); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setCopied(false); } }} className="inline-flex h-9 items-center gap-1.5 rounded border border-line px-3 text-sm text-ink hover:border-line-2">{copied ? <><Check className="h-4 w-4 text-good" />Copied</> : <><Copy className="h-4 w-4" />Copy</>}</button>
        </div>
      </section>
    </div>
  );
}
