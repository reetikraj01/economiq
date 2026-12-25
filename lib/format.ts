// Formatting helpers. All dates are shown in India Standard Time.
const IST = "Asia/Kolkata";

export function fmtDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? iso + "T00:00:00+05:30" : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, ...opts }).format(d);
}

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return fmtDate(iso, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) + " IST";
}

export function fmtNum(v: number | null | undefined, unit = "", decimals?: number) {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  if (decimals !== undefined) return new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);
  const abs = Math.abs(v);
  let digits = 2;
  if (unit.includes("crore") && abs >= 1000) return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(v);
  if (abs >= 1000) digits = 0;
  else digits = 2;
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(v);
}

/** Change between two values in the indicator's own unit, e.g. "+0.08 pp" for rates. */
export function fmtChange(v: number | null | undefined, unit: string) {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  const pct = unit.includes("%") || unit.startsWith("index");
  const isPct = unit.includes("%");
  if (v === 0) return "no change";
  const sign = v > 0 ? "+" : "−";
  const abs = Math.abs(v);
  const n = new Intl.NumberFormat("en-IN", { maximumFractionDigits: abs >= 100 ? 0 : 2 }).format(abs);
  return `${sign}${n}${isPct ? " pp" : pct ? " pts" : ""}`;
}

export function ageLabel(iso: string | null | undefined, now = new Date()) {
  if (!iso) return "unknown age";
  const ms = now.getTime() - new Date(iso).getTime();
  const h = Math.floor(ms / 3600000);
  if (h < 1) return "less than an hour ago";
  if (h < 48) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} days ago`;
}

export function shortUnit(unit: string) {
  if (unit === "% YoY") return "%";
  if (unit.startsWith("index")) return "";
  return unit;
}

export const CATEGORY_LABELS: Record<string, string> = {
  macro: "Macroeconomics", banking: "Banking & finance", fmcg: "FMCG", agriculture: "Agriculture", pharma: "Pharmaceuticals", retail: "Retail",
  ecommerce: "E-commerce", quick_commerce: "Quick commerce", corporate: "Corporate strategy", policy: "Government policy", international: "International business",
  technology: "Technology", employment: "Employment", trade: "Trade",
};

export const INDICATOR_CATEGORY_LABELS: Record<string, string> = {
  national_income: "A · National income", inflation: "B · Inflation", industry: "C · Industrial activity", employment: "D · Employment",
  fiscal: "E · Government finances", external: "F · External sector", monetary: "Monetary & banking", agriculture: "Agriculture",
};

export const STATUS_LABEL: Record<string, string> = {
  final: "Final", provisional: "Provisional", revised: "Revised", estimate: "Estimate", projection: "Projection", target: "Target", last_verified: "Last verified value",
};

export const VERIFICATION_LABEL: Record<string, string> = {
  verified_official_document: "Read from official document",
  official_release_via_media: "Official release, via media report",
  official_release_manual_entry: "Official release, entered manually",
  secondary_media: "Media report (market data)",
  private_survey: "Private survey",
  compiled_needs_check: "Compiled – needs checking",
  official_source: "Official source",
  established_media: "Established media",
};

/** A value with its unit written the way a reader says it, e.g. "6.00%", "₹92.40 per US$", "$702.04 bn". */
export function valueWithUnit(v: number, unit: string, decimals?: number) {
  const n = fmtNum(v, unit, decimals);
  if (unit === "% YoY" || unit === "%") return `${n}%`;
  if (unit.startsWith("% of ")) return `${n}% of ${unit.slice(5)}`;
  if (unit === "₹ per USD") return `₹${fmtNum(v, unit, 2)} per US$`;
  if (unit === "US$ billion") return `$${n} bn`;
  if (unit === "₹ per quintal") return `₹${n} per quintal`;
  if (unit === "₹ crore") return `₹${n} crore`;
  if (unit === "₹ lakh crore") return `₹${n} lakh crore`;
  if (unit === "₹") return `₹${n}`;
  if (unit === "million tonnes") return `${n} million tonnes`;
  if (unit.startsWith("index")) return n;
  return `${n} ${unit}`;
}
