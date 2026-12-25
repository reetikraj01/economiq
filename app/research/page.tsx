import type { Metadata } from "next";
import { getArticles, getCompanies, getDecisions, getExplainer, getGd, getSectors, getSummaries } from "@/lib/data";
import { fmtDate, fmtNum, shortUnit } from "@/lib/format";
import { ResearchExplorer, type Doc } from "@/components/ResearchExplorer";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Research Explorer" };

export default function Research() {
  const docs: Doc[] = [];
  for (const s of getSummaries().values()) {
    const l = s.latest;
    const ex = getExplainer(s.indicator.indicator_id);
    const exText = ex ? [ex.what_it_is, ex.reading?.headline, ...(ex.gd_lines ?? []), ...(ex.impact ? [...ex.impact.overall, ...ex.impact.rural, ...ex.impact.urban].map((i) => i.text) : []), ex.depth === "full" ? "rural urban impact explainer" : ""].join(" ") : "";
    docs.push({ kind: "indicator", id: s.indicator.indicator_id, title: s.indicator.indicator_name, text: `${s.indicator.interpretation} ${l?.notes ?? ""} ${s.indicator.category} ${exText}`, href: `/indicators/${s.indicator.indicator_id}/`, fact: l ? `${fmtNum(l.value, s.indicator.unit)} ${shortUnit(s.indicator.unit) || s.indicator.unit} (${l.reference_period})` : "Not yet collected", source: l?.source_name, source_url: l?.source_url, date: l ? fmtDate(l.publication_date) : undefined });
  }
  for (const a of getArticles()) docs.push({ kind: "article", id: a.article_id, title: a.headline, text: `${a.summary} ${a.business_implications} ${a.key_figures.join(" ")} ${a.publisher}`, href: a.article_url, external: true, fact: a.key_figures.slice(0, 2).join(" · "), source: a.publisher, source_url: a.article_url, date: fmtDate(a.publication_timestamp) });
  for (const c of getCompanies()) docs.push({ kind: "company", id: c.id, title: c.name, text: `${c.aliases.join(" ")} ${c.business_model} ${c.products} ${c.market_position} ${c.challenges}`, href: `/companies/${c.id}/` });
  for (const s of getSectors().sectors) docs.push({ kind: "sector", id: s.id, title: s.name, text: `${s.overview} ${s.demand_drivers.join(" ")} ${s.challenges.join(" ")} ${s.opportunities.join(" ")}`, href: `/sectors/${s.id}/` });
  for (const t of getGd().topics) docs.push({ kind: "gd", id: t.id, title: t.title, text: `${t.background} ${t.why_now} ${t.arguments_for.join(" ")} ${t.arguments_against.join(" ")}`, href: `/gd/#${t.id}`, fact: t.provenance === "ai_generated_practice" ? "AI-generated practice topic" : "General theme" });
  for (const d of getDecisions().decisions) docs.push({ kind: "decision", id: d.id, title: `RBI ${d.meeting}: repo ${d.repo_before.toFixed(2)}% → ${d.repo_after.toFixed(2)}%`, text: `${d.reasoning} ${d.inflation_outlook} ${d.growth_outlook} ${d.stance} rbi repo monetary policy`, href: "/monetary-policy/", fact: `${d.change_bps > 0 ? "+" : ""}${d.change_bps} bp · ${d.stance}`, source: d.source_name, source_url: d.source_url, date: fmtDate(d.announcement_date) });

  return (
    <div>
      <PageHeader title="Research Explorer" finding="Search everything, then collect sourced facts into an evidence pack." />
      <ResearchExplorer docs={docs} />
    </div>
  );
}
