"use client";
// Live GD/PI news desk. In the Claude-hosted copy of the dashboard, "Fetch latest news" asks
// Claude to search the web; stories are checked (link from the search results, date in range,
// known category, not a duplicate) and saved one document per day in the artifact's database,
// so they build up day after day. Outside the Claude viewer the desk explains where news comes from.
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ExternalLink, Newspaper, RefreshCw, Square, Trash2 } from "lucide-react";
import { addDays, buildPrompt, checkItems, DESK_CATEGORIES, deskCategoryLabel, istDate, itemsAsText, parseJsonArray, type DeskDay, type DeskItem } from "@/lib/newsdesk-core";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useDesk } from "./useDesk";
import { Badge, Callout, Panel } from "./ui";
import { CopyButton } from "./CopyButton";

type Run =
  | { state: "idle" }
  | { state: "running"; msg: string }
  | { state: "done"; saved: number; found: number; dropped: { headline: string; reason: string }[] }
  | { state: "error"; msg: string };

const PERIODS: [number, string][] = [[1, "Today"], [3, "Last 3 days"], [7, "Last 7 days"]];
const RANGES: [string, string][] = [["7", "Last 7 days"], ["30", "Last 30 days"], ["all", "Everything saved"]];
const IMPORTANCE: Record<number, string> = { 5: "Must know", 4: "High", 3: "Medium", 2: "Low", 1: "Low" };

const SAMPLE_ERRORS: Record<string, string> = {
  not_granted: "Claude was not allowed for this page, so the news desk cannot search. You can allow it the next time you press the button after reloading the page.",
  sampling_disabled: "Claude is not available for this account here, so the desk cannot search.",
  rate_limited: "You have reached a Claude usage limit for now. Nothing was saved — try again later.",
  session_expired: "Your Claude session has expired. Sign in again, then retry.",
  refused: "Claude declined this request. Nothing was saved.",
};

export function NewsDesk() {
  const { env, days, loaded, slow, dbError, canSearch, dbRef, sampleRef } = useDesk(120);
  const [period, setPeriod] = useState(3);
  const [focus, setFocus] = useState<string[]>([]);
  const [run, setRun] = useState<Run>({ state: "idle" });
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [range, setRange] = useState("30");
  const [shown, setShown] = useState(40);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const ctl = useRef<AbortController | null>(null);

  const all = useMemo(() => days.flatMap((d) => d.items.map((i) => ({ ...i, day: d.date }))), [days]);
  // Stories the viewer removed stay out of later fetches.
  const removed = useMemo(() => days.flatMap((d) => d.removed ?? []), [days]);
  const lastFetch = useMemo(() => days.flatMap((d) => d.fetches ?? []).map((f) => f.at).sort().pop(), [days]);
  const today = istDate();

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const min = range === "all" ? "" : addDays(today, -Number(range) + 1);
    return all
      .filter((i) => (!cat || i.category === cat) && i.published >= min && (!t || `${i.headline} ${i.summary} ${i.gd_angle} ${i.publisher}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.published === b.published ? b.importance - a.importance : a.published < b.published ? 1 : -1));
  }, [all, cat, q, range, today]);
  const groups = useMemo(() => {
    const m = new Map<string, typeof list>();
    for (const i of list.slice(0, shown)) m.set(i.published, [...(m.get(i.published) ?? []), i]);
    return [...m.entries()];
  }, [list, shown]);
  const recent = useMemo(() => all.filter((i) => i.published >= addDays(today, -1)).sort((a, b) => b.importance - a.importance), [all, today]);

  async function fetchNews() {
    const sample = sampleRef.current, db = dbRef.current;
    if (!sample || !db) return;
    ctl.current = new AbortController();
    const from = addDays(today, -(period - 1));
    const existing = [...all, ...removed.map((r) => ({ url: r.url, headline: r.headline }))] as DeskItem[];
    setRun({ state: "running", msg: "Searching the web for important stories… this usually takes 30–90 seconds." });
    try {
      const res = await sample(
        buildPrompt({ today, from, to: today, count: 12, focus, recentHeadlines: existing.filter((i) => i.published >= addDays(today, -10)).map((i) => i.headline) }),
        { webSearch: true, cache: false, signal: ctl.current.signal, onText: () => setRun({ state: "running", msg: "Writing up the stories…" }) },
      );
      const raw = parseJsonArray(res.text);
      if (!raw) return setRun({ state: "error", msg: res.truncated ? "Claude's answer was cut short before the list was complete. Nothing was saved — try again, perhaps with fewer topics." : "Claude's answer could not be read as a list of stories. Nothing was saved — try again." });
      const sources = (res.sources ?? []).map((s) => s?.url).filter((u): u is string => typeof u === "string");
      if (!sources.length) return setRun({ state: "error", msg: "Claude returned no web-search results this time, and stories are only kept when their links come from a search. Nothing was saved — try again." });
      const now = new Date().toISOString();
      const { items, dropped } = checkItems(raw, { sources, from, to: today, existing, now });
      setRun({ state: "running", msg: "Saving…" });
      const ref = db.collection("news_days").doc(today);
      let snap = await ref.get();
      if (!snap.exists && snap.metadata.fromCache) snap = await ref.get();
      if (!snap.exists && snap.metadata.fromCache) return setRun({ state: "error", msg: "Saved news could not be reached just now, so nothing was added (to avoid overwriting it). Try again in a minute." });
      const prev = (snap.exists ? (snap.data() as unknown as DeskDay) : null) ?? { date: today, items: [], fetches: [] };
      const prevIds = new Set(prev.items.map((i) => i.id));
      const merged = [...prev.items, ...items.filter((i) => !prevIds.has(i.id))].slice(-150);
      await ref.set({ date: today, updated_at: now, items: merged, fetches: [...(prev.fetches ?? []), { at: now, period_days: period, found: raw.length, saved: items.length, dropped: dropped.length }].slice(-30) });
      setRun({ state: "done", saved: items.length, found: raw.length, dropped });
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "upstream_error";
      if (code === "cancelled") return setRun({ state: "idle" });
      if (code === "invalid_argument") {
        setReadOnly(true);
        return setRun({ state: "error", msg: "You can read this news desk but your access level does not allow saving to it." });
      }
      if (code === "quota_exceeded") return setRun({ state: "error", msg: "The news database is full. Remove some old stories, then try again." });
      setRun({ state: "error", msg: SAMPLE_ERRORS[code] ?? "Something went wrong while fetching. Nothing was saved — try again." });
    }
  }

  async function removeItem(day: string, id: string) {
    const db = dbRef.current;
    if (!db) return;
    setConfirmDel(null);
    try {
      const ref = db.collection("news_days").doc(day);
      const snap = await ref.get();
      if (!snap.exists) return;
      const d = snap.data() as unknown as DeskDay;
      const gone = d.items.find((i) => i.id === id);
      await ref.set({ ...d, items: d.items.filter((i) => i.id !== id), removed: [...(d.removed ?? []), ...(gone ? [{ id, url: gone.url, headline: gone.headline }] : [])].slice(-300), updated_at: new Date().toISOString() });
    } catch (e) {
      if ((e as { code?: string })?.code === "invalid_argument") setReadOnly(true);
    }
  }

  // ── Outside the Claude viewer ──
  if (env === "none" || env === "unavailable") {
    return (
      <Panel id="desk" title="Live GD/PI news desk" subtitle="Daily stories with a GD angle and a likely PI question">
        <p className="text-sm text-muted">
          The live desk works in the Claude-hosted copy of this dashboard, where Claude searches the web for the day&apos;s important stories when you press a button. In this copy, news updates automatically every morning from the news feeds — see the archive below.
        </p>
      </Panel>
    );
  }

  const running = run.state === "running";
  // If this view doesn't confirm web search, fetching is still allowed: without search results
  // there are no source links, so checkItems saves nothing and the viewer is told why.
  const fetchDisabled = env !== "ready" || running || readOnly || !loaded;

  return (
    <Panel
      id="desk"
      title={<span className="inline-flex items-center gap-2"><Newspaper className="h-4 w-4 text-accent" aria-hidden />Live GD/PI news desk</span>}
      subtitle={env === "checking" ? "Connecting…" : `${all.length} ${all.length === 1 ? "story" : "stories"} saved${lastFetch ? ` · last fetched ${fmtDateTime(lastFetch)}` : " · nothing fetched yet"}`}
      right={recent.length ? <CopyButton text={itemsAsText(recent)} label={`Copy last 2 days (${recent.length})`} /> : undefined}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-muted">
            <span className="mb-1 block">Look for news from</span>
            <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="rounded border border-line-2 bg-panel-2 px-2 py-1.5 text-sm text-ink">
              {PERIODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <div className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">Topics {focus.length ? `(${focus.length} chosen)` : "(all)"}</span>
            <div className="flex flex-wrap gap-1.5">
              {DESK_CATEGORIES.map(([id, label]) => {
                const on = focus.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => setFocus(on ? focus.filter((x) => x !== id) : [...focus, id])}
                    className={`rounded border px-2 py-1 text-[11px] ${on ? "border-accent/60 bg-accent/10 text-ink" : "border-line text-muted hover:text-ink"}`}>{label}</button>
                );
              })}
            </div>
          </div>
          {running ? (
            <button type="button" onClick={() => ctl.current?.abort()} className="inline-flex items-center gap-1.5 rounded border border-line-2 px-3 py-2 text-sm text-ink"><Square className="h-3.5 w-3.5" aria-hidden />Stop</button>
          ) : (
            <button type="button" onClick={fetchNews} disabled={fetchDisabled}
              className="inline-flex items-center gap-1.5 rounded bg-accent px-3 py-2 text-sm font-medium text-bg disabled:cursor-not-allowed disabled:opacity-40">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />Fetch latest news
            </button>
          )}
        </div>

        <p className="text-[11px] text-faint">
          Uses your own Claude usage; the first time, Claude asks you to allow this page. Claude searches the web and writes the summaries, GD angles and PI questions (AI-generated — open the source before quoting). A story is saved only if its link came from the search results, its date falls in the chosen period and it is not already saved.
        </p>

        {env === "ready" && !canSearch && <p className="text-xs text-warn">This view did not confirm that Claude can search the web. You can still try: stories are saved only when their links come from a live search, so if Claude cannot search, nothing is saved and you will be told.</p>}
        {running && <p className="text-sm text-accent" role="status">{run.msg}</p>}
        {run.state === "error" && <Callout tone="warn">{run.msg}</Callout>}
        {run.state === "done" && (
          <Callout title={run.saved ? `${run.saved} new ${run.saved === 1 ? "story" : "stories"} saved` : "No new stories saved"}>
            Claude returned {run.found}. {run.dropped.length ? `${run.dropped.length} left out: ` : ""}
            {run.dropped.slice(0, 6).map((d, i) => <span key={i}>{i ? "; " : ""}“{d.headline.slice(0, 60)}” – {d.reason}</span>)}
            {run.dropped.length > 6 ? "…" : ""}
          </Callout>
        )}
        {slow && !loaded && <p className="text-xs text-faint">Saved stories can&apos;t be reached yet…</p>}
        {dbError && <Callout tone="warn">Saved stories could not be loaded in this view.</Callout>}

        {loaded && all.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search saved stories" aria-label="Search saved stories" className="min-w-[10rem] flex-1 rounded border border-line-2 bg-panel-2 px-2 py-1.5 text-sm text-ink placeholder:text-faint" />
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Topic" className="rounded border border-line-2 bg-panel-2 px-2 py-1.5 text-sm text-ink">
              <option value="">All topics</option>
              {DESK_CATEGORIES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
            <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Period" className="rounded border border-line-2 bg-panel-2 px-2 py-1.5 text-sm text-ink">
              {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <span className="text-xs text-faint">{list.length} shown</span>
          </div>
        )}

        {loaded && all.length === 0 && env === "ready" && (
          <p className="rounded-md border border-dashed border-line-2 p-4 text-center text-sm text-muted">No stories saved yet. Press <span className="text-ink">Fetch latest news</span> to collect today&apos;s important stories — they will stay here and build up day by day.</p>
        )}

        {groups.map(([date, items]) => (
          <section key={date} aria-label={`Stories published ${fmtDate(date)}`}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">{fmtDate(date)}</h3>
            <ul className="space-y-2.5">
              {items.map((i) => (
                <li key={`${i.day}-${i.id}`} className="rounded-md border border-line bg-panel-2/30 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge>{deskCategoryLabel(i.category)}</Badge>
                    <Badge tone={i.importance >= 5 ? "warn" : i.importance >= 4 ? "accent" : "neutral"}>{IMPORTANCE[i.importance] ?? "Medium"}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-ink">
                    {/^https:\/\//i.test(i.url) ? <a href={i.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">{i.headline}<ExternalLink className="ml-1 inline h-3 w-3 align-baseline" aria-hidden /></a> : i.headline}
                  </p>
                  <p className="text-[11px] text-faint">{i.publisher} · published {fmtDate(i.published)} · collected {fmtDateTime(i.collected_at)}</p>
                  <p className="mt-1.5 text-sm text-ink/90">{i.summary}</p>
                  {i.key_figures && <p className="mt-1 text-xs text-muted"><span className="font-semibold text-ink">Key figures · </span>{i.key_figures}</p>}
                  {i.why_it_matters && <p className="mt-1 text-xs text-muted"><span className="font-semibold text-ink">Why it matters · </span>{i.why_it_matters}</p>}
                  {i.gd_angle && <p className="mt-1 text-xs text-muted"><span className="font-semibold text-accent">GD angle · </span>{i.gd_angle}</p>}
                  {i.pi_question && <p className="mt-1 text-xs text-muted"><span className="font-semibold text-accent">Possible PI question · </span>{i.pi_question}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CopyButton text={itemsAsText([i])} />
                    {!readOnly && (confirmDel === `${i.day}-${i.id}` ? (
                      <span className="flex items-center gap-1.5 text-xs text-muted">Remove this story?
                        <button type="button" onClick={() => removeItem(i.day, i.id)} className="rounded border border-crit/50 px-2 py-0.5 text-crit">Remove</button>
                        <button type="button" onClick={() => setConfirmDel(null)} className="rounded border border-line-2 px-2 py-0.5">Keep</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmDel(`${i.day}-${i.id}`)} className="inline-flex items-center gap-1 rounded border border-line-2 px-2 py-1 text-xs text-muted hover:text-ink"><Trash2 className="h-3.5 w-3.5" aria-hidden />Remove</button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {list.length > shown && <button type="button" onClick={() => setShown(shown + 40)} className="w-full rounded border border-line-2 py-2 text-sm text-muted hover:text-ink">Show more ({list.length - shown} left)</button>}
      </div>
    </Panel>
  );
}

/** Compact list of the newest saved desk stories, for the Overview page. Renders nothing outside the Claude viewer. */
export function NewsDeskLatest() {
  const { env, days, loaded } = useDesk(7);
  if (env !== "ready" || !loaded) return null;
  const items = days.flatMap((d) => d.items).sort((a, b) => (a.published === b.published ? b.importance - a.importance : a.published < b.published ? 1 : -1)).slice(0, 6);
  return (
    <Panel title="From your news desk" subtitle={items.length ? "Newest saved stories, with GD angles" : "Nothing fetched in the last week"} right={<Link href="/news/#desk" className="text-xs text-accent hover:underline">Open news desk →</Link>}>
      {items.length ? (
        <ul className="space-y-2.5">
          {items.map((i) => (
            <li key={i.id} className="text-sm">
              <p className="text-ink">{/^https:\/\//i.test(i.url) ? <a href={i.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">{i.headline}</a> : i.headline}</p>
              <p className="text-[11px] text-faint">{deskCategoryLabel(i.category)} · {i.publisher} · {fmtDate(i.published)}</p>
              {i.gd_angle && <p className="mt-0.5 text-xs text-muted"><span className="text-accent">GD angle · </span>{i.gd_angle}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Open the news desk and press <span className="text-ink">Fetch latest news</span> to collect today&apos;s stories.</p>
      )}
    </Panel>
  );
}
