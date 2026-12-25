#!/usr/bin/env node
// Import official figures that you typed into data/inbox/observations.csv.
//
// Each row is validated, then APPENDED to the right data/<category>/observations.json.
// Nothing is ever overwritten: if a value for the same indicator and period already
// exists with a different number, the new row is stored as a 'revision' and a
// data-quality warning is recorded.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DATA, OBS_FILES, readJson, writeJsonAtomic, nowIST, log } from "./lib/io.mjs";
import { csvToObjects } from "./lib/csv.mjs";
import { validateObservation } from "./lib/validate.mjs";

export const INBOX_HEADER =
  "indicator_id,value,reference_period,period_start,publication_date,source_name,source_url,observation_status,source_tier,notes";

export function importObservations({ dataDir = DATA, now = new Date(), clearInbox = true } = {}) {
  const inbox = path.join(dataDir, "inbox", "observations.csv");
  const result = { added: [], revisions: [], skipped: [], rejected: [], warnings: [] };
  if (!fs.existsSync(inbox)) return result;
  const rows = csvToObjects(fs.readFileSync(inbox, "utf8"));
  if (!rows.length) return result;

  const registry = readJson(path.join(dataDir, "indicators", "registry.json")).indicators;
  const reg = new Map(registry.map((r) => [r.indicator_id, r]));
  const files = {};
  const load = (dir) => (files[dir] ||= readJson(path.join(dataDir, dir, "observations.json"), { schema_version: 1, observations: [] }));
  const collected = nowIST(now);

  rows.forEach((row, i) => {
    const line = i + 2;
    const r = reg.get(row.indicator_id);
    if (!r) return result.rejected.push({ line, reason: `unknown indicator_id '${row.indicator_id}'` });
    const value = row.value === "" ? NaN : Number(String(row.value).replace(/,/g, ""));
    const obs = {
      observation_id: `${row.indicator_id}|${row.period_start}|${row.publication_date || "nd"}`,
      indicator_id: r.indicator_id,
      indicator_name: r.indicator_name,
      value,
      unit: r.unit,
      reference_period: row.reference_period,
      period_start: row.period_start,
      publication_date: row.publication_date || null,
      collection_timestamp: collected,
      source_name: row.source_name,
      source_url: row.source_url,
      source_tier: Number(row.source_tier || 1),
      frequency: r.frequency,
      observation_status: row.observation_status || "final",
      previous_value: null,
      revision_status: "original",
      verification_status: "official_release_manual_entry",
      notes: row.notes || "",
    };
    const errs = validateObservation(obs, new Set(reg.keys()));
    if (errs.length) return result.rejected.push({ line, reason: errs.join("; ") });

    const dir = OBS_FILES[r.category] || "consumption";
    const f = load(dir);
    if (f.observations.some((o) => o.observation_id === obs.observation_id)) return result.skipped.push({ line, reason: "already imported" });
    const series = f.observations.filter((o) => o.indicator_id === obs.indicator_id).sort((a, b) => a.period_start.localeCompare(b.period_start));
    const samePeriod = series.filter((o) => o.period_start === obs.period_start);
    if (samePeriod.length) {
      const latest = samePeriod[samePeriod.length - 1];
      if (latest.value === obs.value) return result.skipped.push({ line, reason: "same value already stored for this period" });
      obs.revision_status = "revision";
      obs.previous_value = latest.value;
      obs.observation_status = obs.observation_status === "final" ? "revised" : obs.observation_status;
      result.revisions.push(obs.observation_id);
      result.warnings.push(`${r.indicator_name} ${obs.reference_period}: revised from ${latest.value} to ${obs.value} (${obs.source_name}). The earlier value is kept in history.`);
    } else {
      const before = series.filter((o) => o.period_start < obs.period_start);
      obs.previous_value = before.length ? before[before.length - 1].value : null;
      result.added.push(obs.observation_id);
    }
    f.observations.push(obs);
  });

  for (const [dir, f] of Object.entries(files)) writeJsonAtomic(path.join(dataDir, dir, "observations.json"), f);
  if (clearInbox && (result.added.length || result.revisions.length || result.skipped.length) && !result.rejected.length) {
    fs.writeFileSync(inbox, INBOX_HEADER + "\n");
  }
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = importObservations();
  log("import-observations", { added: r.added.length, revisions: r.revisions.length, skipped: r.skipped.length, rejected: r.rejected.length });
  for (const x of r.rejected) console.error(`  line ${x.line}: ${x.reason}`);
  for (const w of r.warnings) console.warn("  warning:", w);
  if (r.rejected.length) {
    console.error("Some rows were rejected. Fix them in data/inbox/observations.csv – nothing from the file was lost.");
    process.exitCode = 1;
  }
}
