import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getExplainer, getRegistry, getSummaries } from "@/lib/data";
import { fmtChange, fmtDate, INDICATOR_CATEGORY_LABELS, valueWithUnit, VERIFICATION_LABEL } from "@/lib/format";
import { toSeries } from "@/lib/chart";
import { TrendChart } from "@/components/TrendChart";
import { Badge, Callout, ListBlock, NotCollected, PageHeader, Panel, SourceLink, StatusBadge } from "@/components/ui";
import { EvidenceList, GdLines, HowItWorks, ImpactColumns, isStale, RelatedChips, WorkedExample } from "@/components/Explainer";

export const dynamicParams = false;
export function generateStaticParams() {
  return getRegistry().map((r) => ({ id: r.indicator_id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = getRegistry().find((x) => x.indicator_id === id);
  return { title: r ? `${r.indicator_name} – what it means` : "Indicator" };
}

export default async function IndicatorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sums = getSummaries();
  const s = sums.get(id);
  if (!s) notFound();
  const ind = s.indicator;
  const e = getExplainer(id);
  const l = s.latest;
  const full = e?.depth === "full";
  const stale = e && isStale(e, s);
  const v = (x: number) => valueWithUnit(x, ind.unit, ind.decimals);

  return (
    <div className="space-y-5">
      <Link href="/indicators/" className="inline-flex items-center gap-1 text-xs text-accent hover:underline"><ArrowLeft className="h-3.5 w-3.5" aria-hidden />All indicator explainers</Link>

      <PageHeader
        title={`Indicator explainer · ${(INDICATOR_CATEGORY_LABELS[ind.category] ?? ind.category).replace(/^[A-F] · /, "")}`}
        finding={<>{ind.indicator_name}{l && <>: <span className="num">{v(l.value)}</span> <span className="text-base font-normal text-muted">({l.reference_period})</span></>}</>}
      >
        <span className="flex flex-wrap gap-1.5">
          {full ? <Badge tone="good">Full explainer: economy, rural and urban impact with evidence</Badge> : <Badge>Definition and how to read it</Badge>}
          {e?.ai_assisted && (full
            ? <Badge tone="warn" title="Explanations were drafted with AI assistance from the cited sources. Figures in the 'Current reading' box come straight from the stored data.">AI-assisted analysis · every claim sourced</Badge>
            : <Badge tone="warn" title="Definition drafted with AI assistance; general background, not a sourced analysis of current data.">AI-assisted definition</Badge>)}
        </span>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Current reading" subtitle="Latest stored observation">
          {l ? (
            <div className="space-y-3">
              <div>
                <p className="num text-3xl font-semibold text-ink">{v(l.value)}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">{l.reference_period}{l.observation_status !== "final" && <StatusBadge status={l.observation_status} />}</p>
              </div>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs">
                <dt className="text-faint">Previous</dt>
                <dd className="text-muted">{s.previous ? <><span className="num text-ink">{v(s.previous.value)}</span> ({s.previous.reference_period}) · <span className="num">{fmtChange(s.change, ind.unit)}</span></> : "No earlier value stored"}</dd>
                <dt className="text-faint">A year earlier</dt>
                <dd className="text-muted">{s.yearAgo ? <><span className="num text-ink">{v(s.yearAgo.value)}</span> ({s.yearAgo.reference_period}) · <span className="num">{fmtChange(s.yoyChange, ind.unit)}</span></> : "Not stored on a comparable basis"}</dd>
                <dt className="text-faint">Published</dt>
                <dd className="text-muted">{fmtDate(l.publication_date)}</dd>
                <dt className="text-faint">Verification</dt>
                <dd className="text-muted">{VERIFICATION_LABEL[l.verification_status] ?? l.verification_status} · Tier {l.source_tier}</dd>
                <dt className="text-faint">Source</dt>
                <dd><SourceLink name={l.source_name} url={l.source_url} /></dd>
              </dl>
              {l.notes && <p className="text-xs text-muted"><span className="font-semibold text-ink">Note · </span>{l.notes}</p>}
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <NotCollected>No observation stored yet</NotCollected>
              <p className="text-xs text-muted">Official source: <SourceLink name={ind.official_source_name} url={ind.official_source_url} /></p>
            </div>
          )}
        </Panel>
        <Panel title="Trend" subtitle={`${ind.unit} · ${ind.frequency} · stored observations only`}>
          {s.series.length > 1 ? (
            <TrendChart series={[toSeries(s)]} unit={ind.unit} step={ind.frequency === "per-policy"} band={ind.target_band} refLine={ind.unit.startsWith("index") ? { y: 50, label: "50 = no change" } : undefined} height={220} />
          ) : (
            <p className="py-10 text-center text-xs text-faint">{s.series.length === 1 ? "Only one observation stored — a trend appears once more periods are added." : "No observations yet."}</p>
          )}
          <p className="mt-2 text-[11px] text-faint">Official source for updates: <SourceLink name={ind.official_source_name} url={ind.official_source_url} /></p>
        </Panel>
      </div>

      <div className={`grid gap-5 ${full ? "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}>
        <Panel title="What it is">
          <div className="space-y-3 text-sm">
            <p className="text-ink/90">{e?.what_it_is ?? ind.interpretation}</p>
            {e?.analogy && <Callout title="In plain words">{e.analogy}</Callout>}
            {e?.how_to_read && <ListBlock title="How to read it" items={e.how_to_read} />}
            {e?.why_it_matters && <p className="text-muted"><span className="font-semibold text-ink">Why it matters · </span>{e.why_it_matters}</p>}
            {e && <p className="text-xs text-muted"><span className="font-semibold text-ink">Dashboard note · </span>{ind.interpretation}</p>}
          </div>
        </Panel>
        {full && e?.how_it_works && (
          <Panel title="How it works" subtitle="The chain from this number to the real economy">
            <HowItWorks steps={e.how_it_works} />
          </Panel>
        )}
      </div>

      {full && e?.reading && (
        <Panel title={`What ${v(e.reading.value)} means now`} subtitle={`Written for ${e.reading.period} · reviewed ${fmtDate(e.last_reviewed)}`}>
          {stale && (
            <div className="mb-3">
              <Callout tone="warn" title="Newer data has arrived since this was written">
                This section describes {v(e.reading.value)} ({e.reading.period}). The latest stored value is {l ? `${v(l.value)} (${l.reference_period})` : "different"}. The definitions and mechanisms still apply; check the current reading above before quoting the analysis.
              </Callout>
            </div>
          )}
          <p className="text-base font-medium text-ink">{e.reading.headline}</p>
          <p className="mt-2 max-w-4xl text-sm text-muted">{e.reading.text}</p>
        </Panel>
      )}

      {full && e?.impact && (
        <section aria-labelledby="impact-h" className="space-y-3">
          <div>
            <h2 id="impact-h" className="text-base font-semibold text-ink">Impact on the Indian economy</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span><Badge tone="good">Already visible</Badge> shows up in data or announcements published since the change</span>
              <span><Badge tone="accent">Expected</Badge> what RBI, theory and the last comparable cycle suggest — not yet measurable</span>
            </p>
          </div>
          <ImpactColumns e={e} />
        </section>
      )}

      {full && e?.evidence && (
        <Panel title="Proof: evidence and sources" subtitle="Numbers in square brackets above point here. Every item links to its source.">
          <EvidenceList e={e} />
        </Panel>
      )}

      {full && <WorkedExample e={e!} />}

      {full && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {e?.gd_lines && <GdLines lines={e.gd_lines} />}
          {e?.caveats?.length ? (
            <Panel title="Caveats" subtitle="What this explainer cannot tell you">
              <ListBlock title="Read with care" items={e.caveats} />
            </Panel>
          ) : null}
        </div>
      )}

      {!full && (
        <Callout title="Full impact analysis is not written yet for this indicator">
          This page gives the definition and how to read it. Full explainers — with rural, urban and economy-wide impact, evidence and worked examples — currently cover 20 key indicators. <Link href="/indicators/" className="text-accent hover:underline">See the list</Link>.
        </Callout>
      )}

      {e?.related?.length ? (
        <Panel title="Related indicators">
          <RelatedChips ids={e.related} sums={sums} />
        </Panel>
      ) : null}

      <p className="text-[11px] text-faint">
        {e ? <>Explainer last reviewed {fmtDate(e.last_reviewed)}. </> : null}
        Text explanations are analysis written with AI assistance from the cited sources; they are not official statements. The current reading, trend and history come from the stored observations. Not investment advice.
      </p>
    </div>
  );
}
