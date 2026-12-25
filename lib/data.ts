// Server-side data access. Runs at BUILD time only (static export), reading the
// JSON files in /data. To move to a database later, re-implement these functions –
// the pages only depend on their return types.
import fs from "node:fs";
import path from "node:path";
import { buildSummary } from "./series";
import type { Article, Briefing, Company, Decision, Explainer, GdTopic, Indicator, IndicatorSummary, Observation, Sector, Source, SourceHealth, Status } from "./types";

const DATA = path.join(process.cwd(), "data");
const cache = new Map<string, unknown>();
function read<T>(rel: string, fallback?: T): T {
  if (cache.has(rel)) return cache.get(rel) as T;
  const p = path.join(DATA, rel);
  let v: T;
  try {
    v = JSON.parse(fs.readFileSync(p, "utf8")) as T;
  } catch (e) {
    if (fallback !== undefined) v = fallback;
    else throw e;
  }
  cache.set(rel, v);
  return v;
}

export const BUILD_TIME = new Date().toISOString();
const OBS_DIRS = ["gdp", "inflation", "industry", "employment", "fiscal", "external", "monetary-policy", "agriculture", "consumption"];

export const getRegistry = () => read<{ indicators: Indicator[] }>("indicators/registry.json").indicators;
export const getObservations = (): Observation[] => OBS_DIRS.flatMap((d) => read<{ observations: Observation[] }>(`${d}/observations.json`, { observations: [] }).observations);

let _summaries: Map<string, IndicatorSummary> | null = null;
export function getSummaries() {
  if (!_summaries) {
    const obs = getObservations();
    _summaries = new Map(getRegistry().map((i) => [i.indicator_id, buildSummary(i, obs)]));
  }
  return _summaries;
}
export const getSummary = (id: string) => getSummaries().get(id)!;

export const getDecisions = () => read<{ decisions: Decision[]; note: string }>("monetary-policy/decisions.json");
export const getArticles = () => read<{ articles: Article[] }>("news/articles.json").articles;
export const getCompanies = () => read<{ companies: Company[] }>("companies/companies.json").companies;
export const getSectors = () => read<{ sectors: Sector[]; note: string }>("sectors/sectors.json");
export const getGd = () => read<{ topics: GdTopic[]; provenance_types: Record<string, string> }>("gd-topics/topics.json");
export const getSources = () => read<{ sources: Source[]; hierarchy: { tier: number; label: string; examples: string }[] }>("sources/sources.json");
export const getHealth = () => read<{ updated: string; sources: Record<string, SourceHealth> }>("meta/source-health.json", { updated: "", sources: {} });
export const getStatus = () => read<Status>("meta/status.json");
export const getBriefing = () => read<Briefing>("daily-briefings/latest.json", { briefing_date: "", generated_at: "", window_days: 0, window_note: "No briefing generated yet.", items: [] });
export const getRecruitmentContext = () => read<{ source_name: string; source_note: string; cohort: string; accepted_offer_distribution: { sector: string; share_pct: number }[]; caveat: string; priority_sectors: string[] }>("companies/recruitment-context.json");
export const getQuickCommerce = () => read<any>("retail/quick-commerce.json");
export const getFmcg = () => read<any>("consumption/fmcg-results.json");
export const getDairy = () => read<any>("agriculture/dairy.json");
export const getMsp = () => read<any>("agriculture/msp-rabi-2027-28.json");

let _explainers: Map<string, Explainer> | null = null;
/** Explainers keyed by indicator_id (data/explainers/*.json). */
export function getExplainers() {
  if (!_explainers) {
    const dir = path.join(DATA, "explainers");
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : [];
    _explainers = new Map(files.map((f) => { const e = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Explainer; return [e.indicator_id, e]; }));
  }
  return _explainers;
}
export const getExplainer = (id: string) => getExplainers().get(id) ?? null;

export function sectorName(id: string) {
  return getSectors().sectors.find((s) => s.id === id)?.name ?? id;
}

/** Collect every documented case where sources disagree or a value needs checking. */
export function getDataQualityWarnings() {
  const out: { where: string; text: string; source_url?: string }[] = [];
  for (const o of getObservations()) {
    if (/DATA-QUALITY/i.test(o.notes)) out.push({ where: `${o.indicator_name} · ${o.reference_period}`, text: o.notes.replace(/^DATA-QUALITY:\s*/i, ""), source_url: o.source_url });
    if (o.verification_status === "compiled_needs_check" && o.indicator_id === "repo_rate") out.push({ where: `${o.indicator_name} · ${o.reference_period}`, text: "Compiled entry – confirm against the original RBI statement.", source_url: o.source_url });
    if (o.observation_status === "last_verified") out.push({ where: `${o.indicator_name} · ${o.reference_period}`, text: o.notes, source_url: o.source_url });
  }
  for (const c of getFmcg().companies) if (c.data_quality) out.push({ where: `${c.name} · ${c.period}`, text: c.data_quality });
  return out;
}

export function statusIsOk(s: Status) {
  return s.last_run.status === "success";
}
