import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateAll, validateObservation, validateGdTopic, checkAppendOnly } from "../scripts/lib/validate.mjs";

const j = (p) => JSON.parse(fs.readFileSync(new URL(`../data/${p}`, import.meta.url), "utf8"));
const obsFiles = ["gdp", "inflation", "industry", "employment", "fiscal", "external", "monetary-policy", "agriculture", "consumption"];

test("the shipped dataset is valid", () => {
  const errors = validateAll({
    registry: j("indicators/registry.json").indicators,
    observations: obsFiles.flatMap((f) => j(`${f}/observations.json`).observations),
    articles: j("news/articles.json").articles,
    gdTopics: j("gd-topics/topics.json").topics,
    decisions: j("monetary-policy/decisions.json").decisions,
    companies: j("companies/companies.json").companies,
    sectors: j("sectors/sectors.json").sectors,
  });
  assert.deepEqual(errors, []);
});

test("observations without a source, a number or a date are rejected", () => {
  const base = j("inflation/observations.json").observations[0];
  assert.deepEqual(validateObservation(base), []);
  assert.ok(validateObservation({ ...base, value: null }).length);
  assert.ok(validateObservation({ ...base, source_url: "" }).length);
  assert.ok(validateObservation({ ...base, publication_date: null, notes: "" }).length);
  assert.ok(validateObservation({ ...base, frequency: "sometimes" }).length);
});

test("AI-generated GD topics must be labelled; verified ones need a source", () => {
  const t = j("gd-topics/topics.json").topics.find((x) => x.provenance === "ai_generated_practice");
  assert.deepEqual(validateGdTopic(t), []);
  assert.ok(validateGdTopic({ ...t, provenance_note: "Asked by HUL in 2025" }).length);
  assert.ok(validateGdTopic({ ...t, provenance: "verified_company_gd", source_url: undefined }).length);
});

test("append-only check catches deleted or overwritten history", () => {
  const old = [{ observation_id: "x|1", value: 1, reference_period: "A", source_url: "u" }];
  assert.deepEqual(checkAppendOnly(old, [...old, { observation_id: "x|2", value: 2 }]), []);
  assert.equal(checkAppendOnly(old, []).length, 1);
  assert.equal(checkAppendOnly(old, [{ ...old[0], value: 9 }]).length, 1);
});
