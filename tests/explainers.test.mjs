import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { emi, interest, realChange, runCalc } from "../scripts/lib/explainer-calc.mjs";
import { validateExplainer } from "../scripts/lib/validate.mjs";

const dir = new URL("../data/explainers/", import.meta.url);
const registry = JSON.parse(fs.readFileSync(new URL("../data/indicators/registry.json", import.meta.url), "utf8")).indicators;
const ids = new Set(registry.map((r) => r.indicator_id));
const load = (id) => JSON.parse(fs.readFileSync(new URL(`${id}.json`, dir), "utf8"));
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => load(f.replace(/\.json$/, "")));

test("EMI and interest formulas match textbook values", () => {
  // ₹1,00,000 at 12% for 1 year → EMI ₹8,884.88 (standard example)
  assert.equal(Math.round(emi(100000, 12, 1) * 100) / 100, 8884.88);
  // ₹10 lakh at 8.5% for 20 years → ₹8,678 a month
  assert.equal(Math.round(emi(1000000, 8.5, 20)), 8678);
  assert.equal(Math.round(interest(1e10, 5.75, 1)), 1575342);
  assert.equal(Math.round(realChange(7.2, 6.17) * 100) / 100, 0.97);
  assert.throws(() => runCalc({ type: "guess" }));
});

test("every indicator in the registry has exactly one explainer", () => {
  const seen = all.map((e) => e.indicator_id);
  assert.equal(new Set(seen).size, seen.length);
  assert.deepEqual([...ids].filter((id) => !seen.includes(id)), []);
});

test("all shipped explainers pass validation (including worked-example arithmetic)", () => {
  for (const e of all) assert.deepEqual(validateExplainer(e, ids), [], e.indicator_id);
});

test("full explainers split impact into economy, rural and urban, with sourced evidence", () => {
  const full = all.filter((e) => e.depth === "full");
  assert.equal(full.length, 20);
  for (const e of full) {
    for (const seg of ["overall", "rural", "urban"]) assert.ok(e.impact[seg].length > 0, `${e.indicator_id} ${seg}`);
    assert.ok(e.evidence.every((x) => /^https?:\/\//.test(x.source_url)), e.indicator_id);
    assert.equal(e.ai_assisted, true);
  }
});

test("validator rejects a tampered worked example and an unsourced 'observed' claim", () => {
  const repo = load("repo_rate");
  const bad = structuredClone(repo);
  bad.worked_example.rows[0].calc.expect = [1, 2];
  assert.ok(validateExplainer(bad, ids).some((m) => m.includes("do not match the formula")));
  const bad2 = structuredClone(repo);
  bad2.impact.rural.push({ text: "Farmers are happier", type: "observed" });
  assert.ok(validateExplainer(bad2, ids).some((m) => m.includes("needs an evidence reference")));
  const bad3 = structuredClone(repo);
  bad3.evidence[0].source_url = "";
  assert.ok(validateExplainer(bad3, ids).some((m) => m.includes("source_url")));
});

test("the repo explainer was written for the latest stored repo rate", () => {
  const obs = JSON.parse(fs.readFileSync(new URL("../data/monetary-policy/observations.json", import.meta.url), "utf8")).observations
    .filter((o) => o.indicator_id === "repo_rate").sort((a, b) => (a.period_start < b.period_start ? 1 : -1));
  assert.equal(load("repo_rate").reading.value, obs[0].value);
});
