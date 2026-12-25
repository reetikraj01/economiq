#!/usr/bin/env node
// Validate every data file. Exits with code 1 if anything is wrong, which stops the
// GitHub workflow BEFORE it commits or deploys – so bad data never replaces good data.
import { execSync } from "node:child_process";
import { readJson, loadAllObservations, loadExplainers, OBS_FILES, log } from "./lib/io.mjs";
import { validateAll, checkAppendOnly } from "./lib/validate.mjs";

export function loadDataset() {
  return {
    registry: readJson("indicators/registry.json").indicators,
    observations: loadAllObservations(),
    articles: readJson("news/articles.json").articles,
    gdTopics: readJson("gd-topics/topics.json").topics,
    decisions: readJson("monetary-policy/decisions.json").decisions,
    companies: readJson("companies/companies.json").companies,
    sectors: readJson("sectors/sectors.json").sectors,
    explainers: loadExplainers(),
  };
}

function gitHeadJson(rel) {
  try {
    return JSON.parse(execSync(`git show HEAD:data/${rel}`, { stdio: ["ignore", "pipe", "ignore"] }).toString());
  } catch {
    return null; // no git history yet (first commit) – nothing to compare against
  }
}

const ds = loadDataset();
const errors = validateAll(ds);

// Append-only check against the last committed version (when git history exists).
for (const dir of new Set(Object.values(OBS_FILES))) {
  const old = gitHeadJson(`${dir}/observations.json`);
  if (!old) continue;
  const now = ds.observations.filter((o) => o._file === dir);
  for (const v of checkAppendOnly(old.observations, now)) errors.push(`history (${dir}): ${v}`);
}
const oldNews = gitHeadJson("news/articles.json");
if (oldNews) for (const v of checkAppendOnly(oldNews.articles, ds.articles, "article_id", ["article_url", "publication_timestamp"])) errors.push(`history (news): ${v}`);

// An indicator without an explainer is allowed (its page shows the registry note), but say so.
const withExplainer = new Set(ds.explainers.map((x) => x.indicator_id));
const noExplainer = ds.registry.filter((r) => !withExplainer.has(r.indicator_id)).map((r) => r.indicator_id);
if (noExplainer.length) console.warn(`  ! ${noExplainer.length} indicator(s) have no explainer yet: ${noExplainer.join(", ")}`);

log("validate-data", { indicators: ds.registry.length, explainers: ds.explainers.length, observations: ds.observations.length, articles: ds.articles.length, companies: ds.companies.length, sectors: ds.sectors.length, gd_topics: ds.gdTopics.length, errors: errors.length });
if (errors.length) {
  for (const e of errors.slice(0, 100)) console.error("  ✗", e);
  process.exit(1);
}
console.log("  ✓ all data files valid");
