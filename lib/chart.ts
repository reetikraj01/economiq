// Turn indicator summaries into chart series (pure; safe on server and client).
import type { IndicatorSummary } from "./types";
import type { ChartSeries } from "@/components/TrendChart";

export const SERIES_COLORS = ["#338ced", "#e76624", "#00a888"]; // validated for the dark surface (max 3 per chart)

export function toSeries(s: IndicatorSummary, color = SERIES_COLORS[0], name?: string, label: (p: string, ref: string) => string = (_p, ref) => ref): ChartSeries {
  return {
    key: s.indicator.indicator_id,
    name: name ?? s.indicator.indicator_name,
    color,
    data: s.series.map((o) => ({ x: o.period_start, label: label(o.period_start, o.reference_period), y: o.value })),
  };
}

export const monthLabel = (p: string) => new Date(p + "T00:00:00Z").toLocaleString("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
