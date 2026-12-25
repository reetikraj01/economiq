"use client";
// GD topic repository with strict provenance separation.
import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { GdTopic } from "@/lib/types";

const PROV: { id: GdTopic["provenance"]; label: string; tone: string; help: string }[] = [
  { id: "verified_company_gd", label: "Verified company GDs", tone: "border-good/50 text-good", help: "Actual topics documented from company GDs – each needs a source (placement report, recruiter mail, senior's documented account)." },
  { id: "verified_admission_gd", label: "Verified admission GDs", tone: "border-good/50 text-good", help: "Actual institute admission GD topics with a source." },
  { id: "general_theme", label: "General MBA themes", tone: "border-line-2 text-muted", help: "Evergreen discussion themes. Not claimed to have been asked anywhere." },
  { id: "ai_generated_practice", label: "AI-generated practice topics", tone: "border-serious/50 text-serious", help: "Built by ECONOMIQ from current sourced data. Never a verified previous-year topic." },
];
const CATS = ["economics", "business", "agriculture", "rural_development", "banking", "fmcg", "technology", "government_policy", "social_issues", "ethics", "sustainability"];
const label = (c: string) => c.replace("_", " ").replace(/^\w/, (x) => x.toUpperCase());

function L({ t, items }: { t: string; items: string[] }) {
  if (!items?.length) return null;
  return <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">{t}</h4><ul className="space-y-1 text-sm">{items.map((x, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden />{x}</li>)}</ul></div>;
}

export function GdExplorer({ topics }: { topics: GdTopic[] }) {
  const [prov, setProv] = useState<string>("ai_generated_practice");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    const t = topics.find((x) => x.id === h);
    if (t) { setProv(t.provenance); setOpenId(h); setTimeout(() => document.getElementById(h)?.scrollIntoView({ block: "start" }), 60); }
  }, [topics]);
  const list = useMemo(() => topics.filter((t) => t.provenance === prov && (!cat || t.category === cat) && (!q || `${t.title} ${t.background}`.toLowerCase().includes(q.toLowerCase()))), [topics, prov, cat, q]);
  const meta = PROV.find((p) => p.id === prov)!;

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Topic provenance" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {PROV.map((p) => {
          const n = topics.filter((t) => t.provenance === p.id).length;
          return (
            <button key={p.id} role="tab" aria-selected={prov === p.id} onClick={() => setProv(p.id)} className={`rounded-lg border p-3 text-left ${prov === p.id ? "border-accent/60 bg-accent/5" : "border-line bg-panel hover:border-line-2"}`}>
              <span className={`inline-block rounded border px-1.5 text-[11px] ${p.tone}`}>{p.label}</span>
              <span className="num ml-2 text-sm text-ink">{n}</span>
              <span className="mt-1 block text-[11px] text-muted">{p.help}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <input id="gd-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topics" aria-label="Search topics" className="h-9 rounded border border-line bg-panel px-2 text-ink placeholder:text-faint" />
        <select id="gd-cat" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className="h-9 rounded border border-line bg-panel px-2 text-ink"><option value="">All categories</option>{CATS.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
      </div>

      {!list.length && (
        <div className="rounded-lg border border-line bg-panel p-5 text-sm text-muted">
          {prov.startsWith("verified_") ? (
            <>
              <p className="font-medium text-ink">No verified topics recorded yet.</p>
              <p className="mt-1">ECONOMIQ will not invent past GD topics. Add one to <code>data/gd-topics/topics.json</code> only when you have evidence, with <code>provenance</code> set to <code>{prov}</code> and a <code>source_url</code> or <code>source_reference</code> (e.g. “TSU placement report 2025, p. 14”). The validator rejects verified topics without a source.</p>
            </>
          ) : <p>No topics match.</p>}
        </div>
      )}

      <ul className="space-y-2">
        {list.map((t) => (
          <li key={t.id} id={t.id} className="scroll-mt-20 rounded-lg border border-line bg-panel">
            <details open={openId === t.id}>
              <summary className="block p-4">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className={`rounded border px-1.5 ${meta.tone}`}>{meta.label.replace(/s$/, "")}</span>
                  <span className="rounded border border-line-2 px-1.5 text-muted">{label(t.category)}</span>
                  <span className="text-faint">added {t.created_date}</span>
                </div>
                <p className="mt-1.5 font-medium text-ink">{t.title}</p>
                {t.why_now && <p className="mt-1 text-sm text-muted">{t.why_now}</p>}
              </summary>
              <div className="space-y-4 border-t border-line p-4">
                <p className="rounded border border-serious/30 bg-serious/5 px-2 py-1.5 text-xs text-serious">{t.provenance_note}</p>
                {t.background ? (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Background</h4><p className="text-sm">{t.background}</p></div>
                      <div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Why it is relevant now</h4><p className="text-sm">{t.why_now}</p></div>
                    </div>
                    <div>
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Supporting statistics</h4>
                      <ul className="space-y-1 text-sm">{t.statistics.map((s) => <li key={s.text} className="flex flex-wrap gap-x-2"><span className="num">{s.text}</span><a href={s.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">{s.source_name}<ExternalLink className="h-3 w-3" /></a></li>)}</ul>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <L t="Arguments in favour" items={t.arguments_for} />
                      <L t="Arguments against" items={t.arguments_against} />
                      <L t="Stakeholders" items={t.stakeholders} />
                      <L t="Business implications" items={t.business_implications} />
                      <L t="Rural economy implications" items={t.rural_implications} />
                    </div>
                    <div className="rounded-md border border-accent/30 bg-accent/5 p-3"><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">Possible balanced conclusion</h4><p className="text-sm">{t.balanced_conclusion}</p></div>
                  </>
                ) : <p className="text-sm text-muted">Theme only – build your own arguments with evidence from the Research Explorer.</p>}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
