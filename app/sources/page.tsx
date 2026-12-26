import type { Metadata } from "next";
import { BUILD_TIME, getDataQualityWarnings, getHealth, getSources, getStatus } from "@/lib/data";
import { fmtDateTime } from "@/lib/format";
import { Freshness } from "@/components/Freshness";
import { RepoSettings } from "@/components/RepoSettings";
import { Badge, PageHeader, Panel, SourceLink, TierBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Sources & Settings" };

const RULES = [
  "Every statistic has a source.", "Every statistic has a reference period.", "Every article has a publication date.", "Missing values are never fabricated – they show as “Not yet collected” or “Not disclosed”.",
  "Official figures are never silently replaced by secondary estimates.", "Estimates and projections are labelled.", "Historical values are kept.", "Historical observations are never overwritten – revisions are new rows.",
  "Retrieval time is stored separately from publication time.", "Disagreements between sources are shown as data-quality warnings.", "Search-result snippets are not the sole evidence for numbers.", "Website access rules and feed terms are respected – only headlines, short descriptions and links are stored.",
];

const HEALTH_TONE: Record<string, "good" | "crit" | "neutral" | "warn"> = { ok: "good", error: "crit", disabled: "neutral", never_run: "warn" };

export default function SourcesPage() {
  const { sources, hierarchy } = getSources();
  const health = getHealth();
  const status = getStatus();
  const dq = getDataQualityWarnings();
  return (
    <div className="space-y-5">
      <PageHeader title="Sources & Settings" finding={<>{sources.length} registered sources in three tiers; {sources.filter((s) => s.type === "rss" && s.enabled).length} news feeds are checked every morning (about 09:00 IST, with backup runs at 11:17 and 16:43 if GitHub skips the first).</>} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Freshness status={status} buildTime={BUILD_TIME} />
        <Panel title="Source hierarchy and data rules">
          <ol className="space-y-2">
            {hierarchy.map((h) => <li key={h.tier} className="text-sm"><TierBadge tier={h.tier} /> <span className="ml-1 text-ink">{h.label}</span><span className="block text-xs text-muted">{h.examples}</span></li>)}
          </ol>
          <ol className="mt-4 grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-2">
            {RULES.map((r, i) => <li key={r} className="flex gap-2"><span className="num text-faint">{String(i + 1).padStart(2, "0")}</span>{r}</li>)}
          </ol>
        </Panel>
      </div>

      <Panel title="Source health monitor" subtitle={`Status of each source in the last collection run${health.updated ? ` · updated ${fmtDateTime(health.updated)}` : ""}`}>
        <div className="scroll-x">
          <table className="grid-table min-w-[980px] text-xs">
            <thead><tr><th>Source</th><th>Tier</th><th>Type</th><th>Status</th><th>Last success</th><th className="text-right">Fetched</th><th className="text-right">New</th><th className="text-right">Duplicates</th><th>Notes / error</th></tr></thead>
            <tbody>
              {sources.map((s) => {
                const h = health.sources[s.id];
                const st = s.type === "rss" ? (s.enabled ? h?.status ?? "never_run" : "disabled") : s.enabled ? "manual" : "disabled";
                return (
                  <tr key={s.id}>
                    <td><SourceLink name={s.name} url={s.feed_url ?? s.homepage} />{s.type === "rss" && !s.url_verified && <span className="block text-[11px] text-faint">Feed address not yet confirmed by a run</span>}</td>
                    <td><TierBadge tier={s.tier} /></td>
                    <td className="text-muted">{s.type === "rss" ? "RSS (automatic)" : "Manual entry (inbox)"}</td>
                    <td><Badge tone={HEALTH_TONE[st] ?? "neutral"}>{st === "never_run" ? "not run yet" : st === "manual" ? "manual" : st}</Badge></td>
                    <td className="text-muted">{h?.last_success ? fmtDateTime(h.last_success) : "—"}</td>
                    <td className="num text-right">{h?.items_fetched ?? "—"}</td>
                    <td className="num text-right">{h?.new_items ?? "—"}</td>
                    <td className="num text-right">{h?.duplicates ?? "—"}</td>
                    <td className="max-w-xs text-muted">{h?.error ? <span className="text-crit">{h.error}</span> : s.access_notes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Data-quality warnings" subtitle="Places where sources disagree or a value still needs checking">
        <ul className="divide-y divide-line">
          {dq.map((d, i) => (
            <li key={i} className="py-2 text-sm first:pt-0">
              <p className="text-ink">{d.where}</p>
              <p className="text-xs text-warn">{d.text}</p>
              {d.source_url && <SourceLink name="Source" url={d.source_url} />}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Manual refresh and editing" subtitle="Links into your GitHub repository – no passwords or tokens are stored in this website">
        <RepoSettings envRepo={process.env.NEXT_PUBLIC_REPO_URL ?? ""} />
      </Panel>
    </div>
  );
}
