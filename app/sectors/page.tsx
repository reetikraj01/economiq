import type { Metadata } from "next";
import Link from "next/link";
import { BUILD_TIME, getArticles, getRecruitmentContext, getSectors } from "@/lib/data";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { BarList } from "@/components/indicators";

export const metadata: Metadata = { title: "Sector Intelligence" };

export default function Sectors() {
  const { sectors, note } = getSectors();
  const articles = getArticles();
  const rc = getRecruitmentContext();
  const now = Date.parse(BUILD_TIME);
  const sorted = [...sectors].sort((a, b) => a.priority - b.priority);
  return (
    <div className="space-y-5">
      <PageHeader title="Sector Intelligence" finding={<>18 sector research pages, ordered by your placement priorities – BFSI, FMCG and CSR/social business made up <span className="num">{rc.accepted_offer_distribution.reduce((n, d) => n + d.share_pct, 0).toFixed(1)}%</span> of accepted offers in the {rc.cohort} cohort.</>}>
        {note}
      </PageHeader>

      <Panel title={`Accepted-offer distribution, ${rc.cohort} cohort`} subtitle={rc.source_name}>
        <BarList rows={rc.accepted_offer_distribution.map((d) => ({ label: d.sector, value: d.share_pct, display: `${d.share_pct}%` }))} note={`${rc.caveat} ${rc.source_note}`} />
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((s) => {
          const news = articles.filter((a) => a.related_sectors.includes(s.id) && now - Date.parse(a.publication_timestamp) < 31 * 86400000).length;
          const researched = s.key_metrics.length > 0 || !/not yet researched/i.test(s.outlook);
          return (
            <Link key={s.id} href={`/sectors/${s.id}/`} className="group flex flex-col rounded-lg border border-line bg-panel p-4 hover:border-line-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-ink group-hover:text-accent">{s.name}</h2>
                <span className="num text-xs text-faint">priority {s.priority}</span>
              </div>
              <p className="mt-1.5 line-clamp-3 text-sm text-muted">{s.overview}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
                <Badge tone={researched ? "good" : "warn"}>{researched ? "Researched" : "Framework – needs research"}</Badge>
                <Badge>{s.key_metrics.length} sourced metrics</Badge>
                <Badge>{s.major_companies.length} companies</Badge>
                <Badge tone={news ? "accent" : "neutral"}>{news} stories (31 days)</Badge>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
