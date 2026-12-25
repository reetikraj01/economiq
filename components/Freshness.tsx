// Data freshness panel – shows exactly how old everything is. Nothing is labelled "live".
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Status } from "@/lib/types";
import { ageLabel, fmtDateTime } from "@/lib/format";
import { Panel } from "./ui";

const RUN_LABEL: Record<string, string> = { success: "Succeeded", partial: "Partly succeeded (some feeds failed)", failed: "Failed", failed_validation: "Failed validation – data discarded", failed_all_sources: "All news feeds failed" };

export function Freshness({ status, buildTime, compact = false }: { status: Status; buildTime: string; compact?: boolean }) {
  const ok = status.last_run.status === "success";
  const rows: [string, React.ReactNode][] = [
    ["Last successful collection", <>{fmtDateTime(status.last_successful_collection)} <span className="text-faint">· {ageLabel(status.last_successful_collection, new Date(buildTime))} at build</span></>],
    ["Collection method", status.last_collection_mode === "manual_research" ? "Manual research (initial build)" : "Automated workflow"],
    ["Last run", <>{RUN_LABEL[status.last_run.status] ?? status.last_run.status} · {fmtDateTime(status.last_run.finished)}</>],
    ["Last deployment (this build)", fmtDateTime(buildTime)],
    ["Failed sources (last run)", <span className="num">{status.failed_source_count}</span>],
    ["New articles (last run)", <span className="num">{status.new_articles}</span>],
    ["Updated indicators (last run)", <span className="num">{status.updated_indicators}</span>],
  ];
  return (
    <Panel title="Data freshness" subtitle="Official releases are point-in-time figures, not live feeds." right={ok ? <CheckCircle2 className="h-4 w-4 text-good" aria-label="Last run succeeded" /> : <AlertTriangle className="h-4 w-4 text-warn" aria-label="Attention needed" />}>
      <dl className="space-y-1.5 text-xs">
        {(compact ? rows.filter((_, i) => [0, 2, 3, 4].includes(i)) : rows).map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-x-3"><dt className="text-muted">{k}</dt><dd className="text-right text-ink">{v}</dd></div>
        ))}
      </dl>
      {status.warnings?.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {status.warnings.map((w, i) => (
            <li key={i} className="flex gap-2 rounded border border-warn/30 bg-warn/5 px-2 py-1.5 text-xs text-warn"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />{w}</li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
