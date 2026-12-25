// Pure functions that turn raw observations into what the UI needs:
// the latest value, the previous period, the year-ago value and the changes.
import type { Indicator, IndicatorSummary, Observation } from "./types";

const TOLERANCE_DAYS: Record<string, number> = { daily: 7, weekly: 7, fortnightly: 8, monthly: 5, quarterly: 10, annual: 40, seasonal: 40, "per-policy": 60 };
const DAY = 86400000;
const NON_ACTUAL = new Set(["projection", "target"]);

export function buildSummary(indicator: Indicator, all: Observation[]): IndicatorSummary {
  const history = all
    .filter((o) => o.indicator_id === indicator.indicator_id)
    .sort((a, b) => a.period_start.localeCompare(b.period_start) || String(a.publication_date).localeCompare(String(b.publication_date)));
  // One row per period: a later revision supersedes the earlier row (which stays in `history`).
  const byPeriod = new Map<string, Observation>();
  for (const o of history) byPeriod.set(o.period_start, o);
  const series = [...byPeriod.values()];
  const actuals = series.filter((o) => !NON_ACTUAL.has(o.observation_status));
  const base = actuals.length ? actuals : series;
  const latest = base.at(-1) ?? null;
  const previous = base.length > 1 ? base[base.length - 2] : null;
  let yearAgo: Observation | null = null;
  if (latest) {
    const target = Date.parse(latest.period_start) - 365 * DAY;
    const tol = (TOLERANCE_DAYS[indicator.frequency] ?? 10) * DAY;
    let best = Infinity;
    for (const o of base) {
      const d = Math.abs(Date.parse(o.period_start) - target);
      if (d <= tol && d < best) { best = d; yearAgo = o; }
    }
  }
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    indicator,
    series,
    history,
    latest,
    previous,
    yearAgo,
    change: latest && previous ? round(latest.value - previous.value) : null,
    yoyChange: latest && yearAgo ? round(latest.value - yearAgo.value) : null,
  };
}
