#!/usr/bin/env node
// ECONOMIQ daily collection run (called by GitHub Actions at ~09:00 IST, or by hand:
// `npm run collect`).
//
//  1. import official figures waiting in data/inbox/observations.csv
//  2. fetch each enabled RSS feed (one failing feed never stops the run)
//  3. drop low-quality items, detect duplicates and recycled stories, classify
//  4. validate EVERYTHING in memory; only if valid, write the files
//  5. build today's briefing, update source health and the status file
//
// If validation fails, the previous dataset is left untouched and the failure is
// recorded in data/meta/status.json so the dashboard shows a warning.
import { pathToFileURL } from "node:url";
import { readJson, writeJsonAtomic, nowIST, log, loadAllObservations } from "./lib/io.mjs";
import { fetchFeed } from "./lib/rss.mjs";
import { articleId, canonicalUrl, assessArticle, isLowQuality, classify, importanceScore, truncate, CATEGORIES } from "./lib/news-utils.mjs";
import { validateAll } from "./lib/validate.mjs";
import { buildBriefing } from "./lib/briefing.mjs";
import { importObservations } from "./import-observations.mjs";

const WHY = {
  macro: "Macro signal – check how it moves inflation, growth or the rupee before using it in an argument.",
  banking: "Watch the effect on lending and deposit rates, NBFC funding costs and credit quality.",
  fmcg: "Read for demand (rural vs urban), pricing and input-cost signals.",
  agriculture: "Check the effect on farm incomes, food prices and agri-input demand.",
  pharma: "Check regulatory and pricing implications.",
  retail: "Consumption and channel-shift signal.",
  ecommerce: "Channel-shift and regulation signal.",
  quick_commerce: "Watch unit economics, store expansion and brand-channel strategy.",
  corporate: "Company strategy move – note scale, rationale and competitive response.",
  policy: "Policy change – identify who gains, who pays and when it takes effect.",
  international: "Global spill-over – trace the channel to India (trade, oil, capital flows).",
  technology: "Technology/digital development – consider adoption and jobs effects.",
  employment: "Labour-market signal – check rural/urban and seasonal effects.",
  trade: "Trade signal – check the effect on the current account and the rupee.",
};

const NUM = /(?:₹|rs\.?\s?|\$|us\$)\s?[\d,.]+(?:\s?(?:lakh crore|crore|lakh|bn|billion|million|trillion|tn))?|[\d.]+\s?(?:%|per cent|bps?|basis points)/gi;

export async function runCollection({ now = new Date(), trigger = "manual", fetcher = fetchFeed } = {}) {
  const started = nowIST(now);
  const status = readJson("meta/status.json", {});
  const health = readJson("meta/source-health.json", { sources: {} });
  const sources = readJson("sources/sources.json").sources;
  const companies = readJson("companies/companies.json").companies;
  const newsFile = readJson("news/articles.json");
  const recruiterIds = new Set(companies.filter((c) => c.recruitment?.status === "documented_2023_25").map((c) => c.id));
  const warnings = [];

  // 1. official figures from the inbox
  let imported = { added: [], revisions: [], rejected: [], warnings: [] };
  try {
    imported = importObservations({ now });
    warnings.push(...imported.warnings);
    if (imported.rejected.length) warnings.push(`${imported.rejected.length} inbox row(s) rejected – see the workflow log.`);
  } catch (e) {
    warnings.push(`Observation import failed: ${e.message}`);
  }

  // 2–3. news feeds
  const archive = [...newsFile.articles];
  const added = [];
  let failed = 0;
  for (const s of sources.filter((x) => x.type === "rss")) {
    const h = (health.sources[s.id] ||= { id: s.id, name: s.name });
    if (!s.enabled) { h.status = "disabled"; continue; }
    h.last_attempt = nowIST(now);
    try {
      const items = await fetcher(s.feed_url);
      let kept = 0, dup = 0, low = 0, nodate = 0, irrelevant = 0;
      for (const it of items.slice(0, 80)) {
        if (!it.title || !it.link) continue;
        if (!it.publication) { nodate++; continue; }
        if (isLowQuality(it.title)) { low++; continue; }
        const text = `${it.title} ${it.description}`;
        const cls = classify(text, companies);
        const relevant = Object.values(CATEGORIES).some((c) => c.kw.some((k) => (" " + text.toLowerCase() + " ").includes(k)));
        if (!relevant) { irrelevant++; continue; }
        const rec = {
          article_id: articleId(it.link),
          headline: it.title,
          publisher: s.name.replace(/\s*\(RSS\)\s*$/, ""),
          article_url: it.link,
          canonical_url: canonicalUrl(it.link),
          publication_timestamp: it.publication,
          publication_time_precision: "time",
          collection_timestamp: nowIST(now),
          category: cls.category,
          summary: truncate(it.description || it.title, 300),
          summary_origin: "feed_description",
          key_figures: [...new Set((text.match(NUM) || []).map((x) => x.trim()))].slice(0, 4),
          business_implications: WHY[cls.category],
          implications_origin: "rule_template",
          related_companies: cls.related_companies,
          related_sectors: cls.related_sectors,
          importance_score: 0,
          verification_status: s.tier === 1 ? "official_source" : "established_media",
          source_tier: s.tier,
          source_id: s.id,
          origin: "rss",
          is_recycled: false,
          recycled_reason: "",
        };
        const verdict = assessArticle(rec, archive, now);
        if (verdict.action === "duplicate") { dup++; continue; }
        if (verdict.action === "recycled") { rec.is_recycled = true; rec.recycled_reason = verdict.reason; }
        rec.importance_score = importanceScore(rec, { now, recruiterIds });
        archive.push(rec);
        added.push(rec);
        kept++;
      }
      Object.assign(h, { status: "ok", last_success: nowIST(now), items_fetched: items.length, new_items: kept, duplicates: dup, low_quality_dropped: low, no_date_dropped: nodate, irrelevant_dropped: irrelevant, error: null });
    } catch (e) {
      failed++;
      Object.assign(h, { status: "error", error: String(e.message || e).slice(0, 200), items_fetched: 0, new_items: 0 });
    }
  }

  // 4. validate before writing anything else
  const dataset = {
    registry: readJson("indicators/registry.json").indicators,
    observations: loadAllObservations(),
    articles: archive,
    gdTopics: readJson("gd-topics/topics.json").topics,
    decisions: readJson("monetary-policy/decisions.json").decisions,
    companies,
    sectors: readJson("sectors/sectors.json").sectors,
  };
  const errors = validateAll(dataset);
  const finished = nowIST(new Date());
  const rssTotal = sources.filter((x) => x.type === "rss" && x.enabled).length;

  if (errors.length) {
    status.last_run = { started, finished, trigger, status: "failed_validation", errors: errors.slice(0, 20) };
    status.warnings = [`Last run (${finished}) produced invalid data and was discarded. Showing the previous valid dataset.`, ...warnings];
    writeJsonAtomic("meta/status.json", status);
    writeJsonAtomic("meta/source-health.json", { ...health, updated: finished });
    log("collection FAILED validation – previous data kept", { errors: errors.length });
    return { ok: false, errors };
  }

  // 5. write
  archive.sort((a, b) => b.publication_timestamp.localeCompare(a.publication_timestamp));
  writeJsonAtomic("news/articles.json", { ...newsFile, articles: archive });
  const briefing = buildBriefing(archive, { now, recruiterIds });
  writeJsonAtomic(`daily-briefings/${briefing.briefing_date}.json`, briefing);
  writeJsonAtomic("daily-briefings/latest.json", briefing);
  writeJsonAtomic("meta/source-health.json", { ...health, updated: finished });

  const anySuccess = rssTotal === 0 || failed < rssTotal;
  status.last_run = { started, finished, trigger, status: failed === 0 ? "success" : anySuccess ? "partial" : "failed_all_sources" };
  if (anySuccess) status.last_successful_collection = finished;
  status.last_collection_mode = "automated";
  status.failed_source_count = failed;
  status.new_articles = added.length;
  status.updated_indicators = new Set([...imported.added, ...imported.revisions].map((id) => id.split("|")[0])).size;
  status.warnings = [
    ...(failed ? [`${failed} of ${rssTotal} news feeds failed in the last run – see Sources & Settings.`] : []),
    ...(anySuccess ? [] : ["No news feed could be reached. News shown is from earlier runs."]),
    ...warnings,
  ];
  writeJsonAtomic("meta/status.json", status);
  log("collection finished", { new_articles: added.length, failed_sources: failed, briefing_items: briefing.items.length, updated_indicators: status.updated_indicators });
  return { ok: true, added: added.length, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const trigger = process.argv.includes("--trigger") ? process.argv[process.argv.indexOf("--trigger") + 1] : "manual";
  runCollection({ trigger })
    .then((r) => { if (!r.ok) process.exitCode = 1; })
    .catch((e) => { console.error(e); process.exitCode = 1; });
}
