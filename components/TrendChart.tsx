"use client";
// Line / step chart for indicator history (Recharts). Thin 2px lines, recessive grid,
// hover crosshair + tooltip, legend only when there are 2+ series.
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface ChartSeries {
  key: string;
  name: string;
  color: string;
  data: { x: string; label: string; y: number | null }[];
}

const AXIS = { fill: "#6b7a94", fontSize: 11 };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tickDate = (t: number) => { const d = new Date(t); return `${MON[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; };

export function TrendChart({ series, unit, step = false, band, refLine, height = 220, yDomain, yTicks }: {
  series: ChartSeries[];
  unit: string;
  step?: boolean;
  band?: [number, number];
  refLine?: { y: number; label: string };
  height?: number;
  yDomain?: [number | "auto", number | "auto"];
  yTicks?: number[];
}) {
  const rows = new Map<string, Record<string, string | number | null>>();
  for (const s of series)
    for (const p of s.data) {
      const r = rows.get(p.x) ?? { x: p.x, t: Date.parse(p.x + "T00:00:00Z"), label: p.label };
      r[s.key] = p.y;
      rows.set(p.x, r);
    }
  const data = [...rows.values()].sort((a, b) => Number(a.t) - Number(b.t));
  const labelOf = (t: unknown) => String(data.find((r) => r.t === t)?.label ?? "");
  if (!data.length) return <p className="py-8 text-center text-xs text-faint">No observations yet.</p>;
  const u = unit === "% YoY" || unit === "%" ? "%" : ` ${unit}`;

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} aria-hidden />{s.name}</li>
          ))}
        </ul>
      )}
      <div style={{ height }} role="img" aria-label={`Chart of ${series.map((s) => s.name).join(", ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="#1f2b42" vertical={false} />
            {band && <ReferenceArea y1={band[0]} y2={band[1]} fill="#6cc4d6" fillOpacity={0.06} stroke="none" ifOverflow="extendDomain" />}
            {refLine && <ReferenceLine y={refLine.y} stroke="#6cc4d6" strokeDasharray="4 4" strokeOpacity={0.7} label={{ value: refLine.label, position: "insideTopLeft", fill: "#9aa8bf", fontSize: 11 }} />}
            <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={tickDate} tick={AXIS} tickLine={false} axisLine={{ stroke: "#2a3a57" }} tickCount={6} minTickGap={24} padding={{ left: 10, right: 10 }} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={48} domain={yDomain ?? ["auto", "auto"]} ticks={yTicks} tickFormatter={(v: number) => `${Number(v.toFixed(2))}`} />
            <Tooltip
              cursor={{ stroke: "#6b7a94", strokeDasharray: "3 3" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-md border border-line-2 bg-panel-2 px-3 py-2 text-xs shadow-lg">
                    <p className="mb-1 text-muted">{labelOf(label)}</p>
                    {payload.map((p) => (
                      <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink">
                        <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} aria-hidden />
                        <span className="text-muted">{series.find((s) => s.key === p.dataKey)?.name}</span>
                        <span className="num ml-auto pl-3">{p.value === null || p.value === undefined ? "—" : `${p.value}${u}`}</span>
                      </p>
                    ))}
                  </div>
                ) : null
              }
            />
            {series.map((s) => (
              <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} type={step ? "stepAfter" : "linear"} connectNulls
                dot={{ r: 4, strokeWidth: 2, stroke: "#0f1726", fill: s.color }} activeDot={{ r: 5, stroke: "#0f1726", strokeWidth: 2 }} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
