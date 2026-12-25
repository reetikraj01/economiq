// File helpers: every write goes to a temp file first and is then renamed,
// so a crash mid-write can never leave a half-written (corrupt) JSON file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DATA = process.env.ECONOMIQ_DATA_DIR || path.join(ROOT, "data");

export const OBS_FILES = {
  national_income: "gdp",
  inflation: "inflation",
  industry: "industry",
  employment: "employment",
  fiscal: "fiscal",
  external: "external",
  monetary: "monetary-policy",
  agriculture: "agriculture",
  consumption: "consumption",
};

export function readJson(rel, fallback = undefined) {
  const p = path.isAbsolute(rel) ? rel : path.join(DATA, rel);
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) {
    if (fallback !== undefined && e.code === "ENOENT") return fallback;
    throw new Error(`Cannot read ${p}: ${e.message}`);
  }
}

export function writeJsonAtomic(rel, obj) {
  const p = path.isAbsolute(rel) ? rel : path.join(DATA, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + "\n");
  fs.renameSync(tmp, p);
}

export function loadAllObservations() {
  const out = [];
  for (const dir of new Set(Object.values(OBS_FILES))) {
    const f = readJson(`${dir}/observations.json`, { observations: [] });
    for (const o of f.observations) out.push({ ...o, _file: dir });
  }
  return out;
}

/** Every data/explainers/*.json file (one per indicator). */
export function loadExplainers() {
  const dir = path.join(DATA, "explainers");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}

export function nowIST(d = new Date()) {
  // ISO timestamp in India Standard Time, e.g. 2026-12-23T09:04:11+05:30
  const t = new Date(d.getTime() + 5.5 * 3600000).toISOString().replace("Z", "");
  return t.slice(0, 19) + "+05:30";
}

export function log(msg, extra) {
  const line = `[${nowIST()}] ${msg}`;
  console.log(extra === undefined ? line : `${line} ${JSON.stringify(extra)}`);
}
