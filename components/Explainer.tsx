// Building blocks for the indicator explainer pages (/indicators/<id>/).
import Link from "next/link";
import { Building2, Landmark, Wheat } from "lucide-react";
import type { Explainer, ExplainerEvidence, ImpactItem, IndicatorSummary } from "@/lib/types";
import { fmtNum } from "@/lib/format";
import { Badge, Callout, Panel, SourceLink } from "./ui";
import { CopyButton } from "./CopyButton";

export const EVIDENCE_GROUPS: { kind: ExplainerEvidence["kind"]; title: string; note: string }[] = [
  { kind: "observed", title: "Already visible in the data", note: "Published figures and announcements since the change." },
  { kind: "rbi_view", title: "RBI's own assessment", note: "What the central bank says, in its statements and minutes." },
  { kind: "rule", title: "Official rules and schemes", note: "How the system is set up — these decide who is and isn't affected." },
  { kind: "past_cycle", title: "What happened last time", note: "Evidence from an earlier, comparable cycle." },
  { kind: "research", title: "Research and industry views", note: "Analysts, rating agencies and industry bodies." },
];

/** Maps evidence ids (e1, e2 …) to display numbers in the order they are listed on the page. */
export function evidenceNumbers(e: Explainer) {
  const order = EVIDENCE_GROUPS.flatMap((g) => (e.evidence ?? []).filter((x) => x.kind === g.kind));
  return new Map(order.map((x, i) => [x.id, i + 1]));
}

/** True when the explainer's "what it means now" text was written for a different value or period than the latest stored one. */
export function isStale(e: Explainer, s: IndicatorSummary) {
  if (!e.reading || !s.latest) return false;
  return Math.abs(e.reading.value - s.latest.value) > 1e-9 || e.reading.period !== s.latest.reference_period;
}

export function HowItWorks({ steps }: { steps: string[] }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {steps.map((t, i) => (
        <li key={i} className="relative flex gap-3 rounded-md border border-line bg-panel-2/40 p-3">
          <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent/50 text-[11px] text-accent">{i + 1}</span>
          <span className="text-sm text-ink/90">{t}</span>
        </li>
      ))}
    </ol>
  );
}

function ImpactList({ items, nums }: { items: ImpactItem[]; nums: Map<string, number> }) {
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={i} className="text-sm">
          <Badge tone={it.type === "observed" ? "good" : "accent"}>{it.type === "observed" ? "Already visible" : "Expected"}</Badge>
          <p className="mt-1 text-ink/90">{it.text}</p>
          {it.ev?.length ? (
            <p className="mt-0.5 text-[11px] text-faint">
              Evidence{" "}
              {it.ev.map((id, k) => (
                <span key={id}>{k > 0 && ", "}<a href={`#ev-${id}`} className="num text-accent hover:underline">[{nums.get(id)}]</a></span>
              ))}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function ImpactColumns({ e }: { e: Explainer }) {
  if (!e.impact) return null;
  const nums = evidenceNumbers(e);
  const cols = [
    { key: "overall", title: "Economy as a whole", icon: Landmark, items: e.impact.overall },
    { key: "rural", title: "Rural economy", icon: Wheat, items: e.impact.rural },
    { key: "urban", title: "Urban economy", icon: Building2, items: e.impact.urban },
  ] as const;
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {cols.map(({ key, title, icon: Icon, items }) => (
        <section key={key} aria-labelledby={`imp-${key}`} className="rounded-lg border border-line bg-panel">
          <h3 id={`imp-${key}`} className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-sm font-semibold text-ink">
            <Icon className="h-4 w-4 text-accent" aria-hidden />{title}
          </h3>
          <div className="p-4"><ImpactList items={items} nums={nums} /></div>
        </section>
      ))}
    </div>
  );
}

export function EvidenceList({ e }: { e: Explainer }) {
  const nums = evidenceNumbers(e);
  return (
    <div className="space-y-5">
      {EVIDENCE_GROUPS.map((g) => {
        const items = (e.evidence ?? []).filter((x) => x.kind === g.kind);
        if (!items.length) return null;
        return (
          <div key={g.kind}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-faint">{g.title}</h3>
            <p className="mb-2 text-[11px] text-faint">{g.note}</p>
            <ol className="space-y-2">
              {items.map((x) => (
                <li key={x.id} id={`ev-${x.id}`} className="flex scroll-mt-20 gap-3 rounded-md border border-line bg-panel-2/30 p-3 target:border-accent/60">
                  <span className="num w-7 shrink-0 text-xs text-accent">[{nums.get(x.id)}]</span>
                  <div className="min-w-0">
                    <p className="text-sm text-ink/90">{x.text}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                      <SourceLink name={x.source_name} url={x.source_url} />
                      <span>{x.when}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

const SEGMENT: Record<string, { label: string; tone: "neutral" | "good" | "accent" }> = {
  overall: { label: "Economy", tone: "neutral" },
  rural: { label: "Rural", tone: "good" },
  urban: { label: "Urban", tone: "accent" },
};

export function WorkedExample({ e }: { e: Explainer }) {
  const w = e.worked_example;
  if (!w) return null;
  const showSeg = new Set(w.rows.map((r) => r.segment)).size > 1;
  return (
    <Panel title={w.title} right={<Badge tone="warn" title="Numbers are calculated from the stated inputs; the inputs are examples, not anyone's actual loan or budget.">Illustration</Badge>}>
      <p className="mb-3 text-xs text-muted">{w.intro}</p>
      <div className="scroll-x">
        <table className="grid-table text-sm">
          <thead>
            <tr>{w.columns.map((c, i) => <th key={i} className={i ? "text-right" : ""}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {w.rows.map((r, i) => (
              <tr key={i}>
                <td className="min-w-[14rem] text-ink">
                  {showSeg && <span className="mr-2 align-middle"><Badge tone={SEGMENT[r.segment].tone}>{SEGMENT[r.segment].label}</Badge></span>}
                  {r.label}
                  {r.note && <p className="mt-0.5 text-[11px] text-faint">{r.note}</p>}
                </td>
                {r.cells.map((c, k) => <td key={k} className="num whitespace-nowrap text-right text-ink">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3"><Callout title="So what?">{w.takeaway}</Callout></div>
    </Panel>
  );
}

export function GdLines({ lines }: { lines: string[] }) {
  return (
    <Panel title="GD-ready lines" subtitle="Short, sourced points you can use in a group discussion or interview — check the latest figure before quoting." right={<CopyButton text={lines.map((l) => `• ${l}`).join("\n")} label="Copy all" />}>
      <ul className="space-y-2">
        {lines.map((l, i) => (
          <li key={i} className="flex gap-2 text-sm text-ink/90"><span className="num mt-px text-xs text-accent">{i + 1}.</span>{l}</li>
        ))}
      </ul>
    </Panel>
  );
}

export function RelatedChips({ ids, sums }: { ids: string[]; sums: Map<string, IndicatorSummary> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const s = sums.get(id);
        if (!s) return null;
        const l = s.latest;
        return (
          <Link key={id} href={`/indicators/${id}/`} className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-muted hover:border-line-2 hover:text-ink">
            {s.indicator.short ?? s.indicator.indicator_name}
            {l && <span className="num ml-1.5 text-ink">{fmtNum(l.value, s.indicator.unit, s.indicator.decimals)}{s.indicator.unit.startsWith("%") ? "%" : ""}</span>}
          </Link>
        );
      })}
    </div>
  );
}
