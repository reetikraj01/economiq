// Data validation rules. A record that fails any rule is rejected; the
// collector then keeps the previous dataset instead of writing bad data.
import { CATEGORIES, SECTORS, articleId } from "./news-utils.mjs";
import { runCalc } from "./explainer-calc.mjs";

export const FREQUENCIES = ["daily", "weekly", "fortnightly", "monthly", "quarterly", "annual", "seasonal", "per-policy"];
export const OBS_STATUS = ["final", "provisional", "revised", "estimate", "projection", "target", "last_verified"];
export const VERIFICATION = ["verified_official_document", "official_release_via_media", "official_release_manual_entry", "secondary_media", "private_survey", "compiled_needs_check"];
export const GD_PROVENANCE = ["verified_company_gd", "verified_admission_gd", "general_theme", "ai_generated_practice"];

const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const isUrl = (s) => typeof s === "string" && /^https?:\/\/[^\s]+\.[^\s]+/.test(s);
const nonEmpty = (s) => typeof s === "string" && s.trim().length > 0;

export function validateObservation(o, registryIds) {
  const e = [];
  for (const k of ["observation_id", "indicator_id", "indicator_name", "unit", "reference_period", "source_name", "collection_timestamp"]) if (!nonEmpty(o[k])) e.push(`${k} missing`);
  if (typeof o.value !== "number" || !Number.isFinite(o.value)) e.push("value must be a finite number (never fabricate: omit the row instead)");
  if (!isDate(o.period_start)) e.push("period_start must be YYYY-MM-DD");
  if (o.publication_date !== null && !isDate(o.publication_date)) e.push("publication_date must be YYYY-MM-DD or null");
  if (o.publication_date === null && !/not captured|approximate/i.test(o.notes || "")) e.push("publication_date null without a note explaining why");
  if (!isUrl(o.source_url)) e.push("source_url must be an http(s) URL");
  if (!FREQUENCIES.includes(o.frequency)) e.push(`frequency '${o.frequency}' invalid`);
  if (!OBS_STATUS.includes(o.observation_status)) e.push(`observation_status '${o.observation_status}' invalid`);
  if (!VERIFICATION.includes(o.verification_status)) e.push(`verification_status '${o.verification_status}' invalid`);
  if (!["original", "revision"].includes(o.revision_status)) e.push("revision_status must be original|revision");
  if (![1, 2, 3].includes(o.source_tier)) e.push("source_tier must be 1, 2 or 3");
  if (registryIds && !registryIds.has(o.indicator_id)) e.push(`unknown indicator_id '${o.indicator_id}'`);
  if (Number.isNaN(Date.parse(o.collection_timestamp))) e.push("collection_timestamp not a timestamp");
  return e;
}

export function validateArticle(a) {
  const e = [];
  for (const k of ["article_id", "headline", "publisher", "article_url", "publication_timestamp", "collection_timestamp", "category", "summary"]) if (!nonEmpty(a[k])) e.push(`${k} missing`);
  if (!isUrl(a.article_url)) e.push("article_url must be http(s)");
  if (nonEmpty(a.article_url) && a.article_id !== articleId(a.article_url)) e.push("article_id does not match URL hash");
  if (Number.isNaN(Date.parse(a.publication_timestamp))) e.push("publication_timestamp invalid (every article needs its original publication date)");
  if (!CATEGORIES[a.category]) e.push(`category '${a.category}' invalid`);
  for (const s of a.related_sectors || []) if (!SECTORS[s]) e.push(`sector '${s}' invalid`);
  if (typeof a.importance_score !== "number" || a.importance_score < 0 || a.importance_score > 100) e.push("importance_score must be 0–100");
  if (![1, 2, 3].includes(a.source_tier)) e.push("source_tier must be 1, 2 or 3");
  return e;
}

export function validateGdTopic(t) {
  const e = [];
  if (!nonEmpty(t.id) || !nonEmpty(t.title)) e.push("id/title missing");
  if (!GD_PROVENANCE.includes(t.provenance)) e.push(`provenance '${t.provenance}' invalid`);
  if (t.provenance === "ai_generated_practice" && !/NOT a verified/i.test(t.provenance_note || "")) e.push("AI-generated topics must say they are NOT verified GD topics");
  if (t.provenance.startsWith("verified_") && !isUrl(t.source_url) && !nonEmpty(t.source_reference)) e.push("verified GD topics need source_url or source_reference");
  for (const s of t.statistics || []) if (!nonEmpty(s.source_name) || !isUrl(s.source_url)) e.push("every GD statistic needs a source name and URL");
  return e;
}

export function validateDecision(d) {
  const e = [];
  for (const k of ["id", "meeting", "announcement_date", "stance", "source_url"]) if (!nonEmpty(d[k])) e.push(`${k} missing`);
  if (!isDate(d.announcement_date)) e.push("announcement_date must be YYYY-MM-DD");
  if (typeof d.repo_before !== "number" || typeof d.repo_after !== "number") e.push("repo_before/after must be numbers");
  if (Math.round((d.repo_after - d.repo_before) * 100) !== d.change_bps) e.push("change_bps inconsistent with rates");
  return e;
}

/** Old records must survive unchanged (append-only history). Returns a list of violations. */
export function checkAppendOnly(oldList, newList, key = "observation_id", fields = ["value", "reference_period", "source_url"]) {
  const now = new Map(newList.map((r) => [r[key], r]));
  const v = [];
  for (const o of oldList) {
    const n = now.get(o[key]);
    if (!n) v.push(`${o[key]} was deleted`);
    else for (const f of fields) if (JSON.stringify(n[f]) !== JSON.stringify(o[f])) v.push(`${o[key]} field '${f}' was overwritten`);
  }
  return v;
}


// ── Indicator explainers (data/explainers/<indicator_id>.json) ──
export const EVIDENCE_KINDS = ["observed", "rbi_view", "rule", "past_cycle", "research"];
const IMPACT_TYPES = ["observed", "expected"];
const strList = (v) => Array.isArray(v) && v.length > 0 && v.every(nonEmpty);

/** Checks one explainer. registryIds: Set of known indicator ids. */
export function validateExplainer(e, registryIds = null) {
  const m = [];
  if (!nonEmpty(e.indicator_id)) return ["missing indicator_id"];
  if (registryIds && !registryIds.has(e.indicator_id)) m.push("indicator_id not in registry");
  if (!["full", "basic"].includes(e.depth)) m.push("depth must be 'full' or 'basic'");
  if (!isDate(e.last_reviewed)) m.push("last_reviewed must be YYYY-MM-DD");
  if (!nonEmpty(e.what_it_is)) m.push("missing what_it_is");
  if (!strList(e.how_to_read)) m.push("how_to_read must be a non-empty list");
  for (const id of e.related || []) if (registryIds && !registryIds.has(id)) m.push(`related: unknown indicator ${id}`);
  if (e.depth === "basic") {
    if (!nonEmpty(e.why_it_matters)) m.push("basic explainer needs why_it_matters");
    return m;
  }
  // Full explainers: every claim about the economy must be traceable.
  if (e.ai_assisted !== true) m.push("full explainer must be labelled ai_assisted: true");
  if (!strList(e.how_it_works)) m.push("how_it_works must be a non-empty list");
  if (!e.reading || typeof e.reading.value !== "number" || !nonEmpty(e.reading.period) || !nonEmpty(e.reading.headline) || !nonEmpty(e.reading.text)) m.push("reading needs value (number), period, headline and text");
  const evIds = new Set();
  if (!Array.isArray(e.evidence) || e.evidence.length < 3) m.push("full explainer needs at least 3 evidence items");
  for (const x of e.evidence || []) {
    if (!nonEmpty(x.id)) m.push("evidence item without id");
    else if (evIds.has(x.id)) m.push(`evidence ${x.id}: duplicate id`);
    evIds.add(x.id);
    if (!EVIDENCE_KINDS.includes(x.kind)) m.push(`evidence ${x.id}: unknown kind ${x.kind}`);
    if (!nonEmpty(x.text) || !nonEmpty(x.source_name)) m.push(`evidence ${x.id}: needs text and source_name`);
    if (!isUrl(x.source_url)) m.push(`evidence ${x.id}: needs a source_url`);
    if (!nonEmpty(x.when)) m.push(`evidence ${x.id}: needs 'when' (reference date or period)`);
  }
  for (const seg of ["overall", "rural", "urban"]) {
    const items = e.impact?.[seg];
    if (!Array.isArray(items) || !items.length) { m.push(`impact.${seg} must be a non-empty list`); continue; }
    for (const it of items) {
      if (!nonEmpty(it.text)) m.push(`impact.${seg}: item without text`);
      if (!IMPACT_TYPES.includes(it.type)) m.push(`impact.${seg}: type must be observed or expected`);
      if (it.type === "observed" && !(it.ev || []).length) m.push(`impact.${seg}: 'observed' item needs an evidence reference: ${it.text.slice(0, 50)}`);
      for (const r of it.ev || []) if (!evIds.has(r)) m.push(`impact.${seg}: unknown evidence ref ${r}`);
    }
  }
  const w = e.worked_example;
  if (!w || !nonEmpty(w.title) || !strList(w.columns) || !Array.isArray(w.rows) || !w.rows.length) m.push("worked_example needs title, columns and rows");
  else
    for (const r of w.rows) {
      if (!Array.isArray(r.cells) || r.cells.length !== w.columns.length - 1) m.push(`worked_example row '${r.label}': needs ${w.columns.length - 1} cells`);
      if (r.calc) {
        try {
          const got = runCalc(r.calc);
          if (JSON.stringify(got) !== JSON.stringify(r.calc.expect)) m.push(`worked_example row '${r.label}': stored numbers ${JSON.stringify(r.calc.expect)} do not match the formula (${JSON.stringify(got)})`);
        } catch (err) {
          m.push(`worked_example row '${r.label}': ${err.message}`);
        }
      }
    }
  if (!strList(e.gd_lines)) m.push("gd_lines must be a non-empty list");
  return m;
}

export function validateAll({ registry, observations, articles, gdTopics, decisions, companies, sectors, explainers = [] }) {
  const errors = [];
  const ids = new Set(registry.map((r) => r.indicator_id));
  if (ids.size !== registry.length) errors.push("registry: duplicate indicator_id");
  const seenObs = new Set();
  for (const o of observations) {
    if (seenObs.has(o.observation_id)) errors.push(`observation ${o.observation_id}: duplicate id`);
    seenObs.add(o.observation_id);
    for (const m of validateObservation(o, ids)) errors.push(`observation ${o.observation_id}: ${m}`);
  }
  const seenArt = new Set();
  for (const a of articles) {
    if (seenArt.has(a.article_id)) errors.push(`article ${a.article_id}: duplicate`);
    seenArt.add(a.article_id);
    for (const m of validateArticle(a)) errors.push(`article ${a.article_id}: ${m}`);
  }
  for (const t of gdTopics) for (const m of validateGdTopic(t)) errors.push(`gd ${t.id}: ${m}`);
  for (const d of decisions) for (const m of validateDecision(d)) errors.push(`decision ${d.id}: ${m}`);
  const sectorIds = new Set(sectors.map((s) => s.id));
  const companyIds = new Set();
  for (const c of companies) {
    if (companyIds.has(c.id)) errors.push(`company ${c.id}: duplicate`);
    companyIds.add(c.id);
    if (!sectorIds.has(c.sector)) errors.push(`company ${c.id}: unknown sector ${c.sector}`);
  }
  for (const s of sectors) for (const id of s.major_companies || []) if (!companyIds.has(id)) errors.push(`sector ${s.id}: unknown company ${id}`);
  for (const a of articles) for (const id of a.related_companies || []) if (!companyIds.has(id)) errors.push(`article ${a.article_id}: unknown company ${id}`);
  const seenEx = new Set();
  for (const x of explainers) {
    if (seenEx.has(x.indicator_id)) errors.push(`explainer ${x.indicator_id}: duplicate`);
    seenEx.add(x.indicator_id);
    for (const m of validateExplainer(x, ids)) errors.push(`explainer ${x.indicator_id}: ${m}`);
  }
  return errors;
}
