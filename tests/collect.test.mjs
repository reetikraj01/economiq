// Integration test: runs the real collector against a temporary copy of /data
// with fake feeds, so it needs no network.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "economiq-"));
process.env.ECONOMIQ_DATA_DIR = tmp;
const fresh = () => {
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.cpSync(new URL("../data", import.meta.url).pathname, tmp, { recursive: true });
};
const read = (rel) => JSON.parse(fs.readFileSync(path.join(tmp, rel), "utf8"));
const { runCollection } = await import("../scripts/collect.mjs");
const { parseFeed } = await import("../scripts/lib/rss.mjs");
const fixture = parseFeed(fs.readFileSync(new URL("./fixtures/sample-rss.xml", import.meta.url), "utf8"));
const NOW = new Date("2026-12-23T06:00:00Z");

test("collects, de-duplicates, drops clickbait and undated items, writes briefing and status", async () => {
  fresh();
  const before = read("news/articles.json").articles.length;
  let calls = 0;
  const r = await runCollection({ now: NOW, trigger: "test", fetcher: async () => (calls++ === 0 ? fixture : []) });
  assert.equal(r.ok, true);
  const arts = read("news/articles.json").articles;
  // fixture has 5 items: 1 kept + 1 duplicate (same canonical URL) + 1 clickbait + 1 undated + 1 kept
  assert.equal(arts.length, before + 2);
  assert.ok(arts.some((a) => a.headline.startsWith("Amul raises milk procurement")));
  const status = read("meta/status.json");
  assert.equal(status.new_articles, 2);
  assert.equal(status.failed_source_count, 0);
  assert.equal(status.last_run.status, "success");
  const health = read("meta/source-health.json").sources;
  const first = Object.values(health).find((h) => h.new_items === 2);
  assert.ok(first && first.duplicates === 1 && first.low_quality_dropped === 1 && first.no_date_dropped === 1);
  assert.ok(read("daily-briefings/latest.json").items.length >= 5);
});

test("a failing feed is recorded but does not stop the run or erase data", async () => {
  fresh();
  const before = read("news/articles.json").articles;
  let n = 0;
  const r = await runCollection({ now: NOW, fetcher: async () => { if (n++ % 2 === 0) throw new Error("HTTP 503"); return []; } });
  assert.equal(r.ok, true);
  const status = read("meta/status.json");
  assert.ok(status.failed_source_count > 0);
  assert.equal(status.last_run.status, "partial");
  assert.equal(read("news/articles.json").articles.length, before.length);
  assert.ok(Object.values(read("meta/source-health.json").sources).some((h) => h.status === "error" && /503/.test(h.error)));
});

test("if every feed fails, last_successful_collection is NOT advanced", async () => {
  fresh();
  const prev = read("meta/status.json").last_successful_collection;
  await runCollection({ now: NOW, fetcher: async () => { throw new Error("offline"); } });
  const status = read("meta/status.json");
  assert.equal(status.last_run.status, "failed_all_sources");
  assert.equal(status.last_successful_collection, prev);
});

test("invalid incoming data is discarded and the previous dataset is kept", async () => {
  fresh();
  const before = fs.readFileSync(path.join(tmp, "news/articles.json"), "utf8");
  const bad = [{ title: "Fertiliser subsidy bill set to rise sharply as import prices climb", link: "ftp://bad.example/x", publication: "2026-12-23T03:00:00.000Z", description: "fertiliser subsidy" }];
  const r = await runCollection({ now: NOW, fetcher: async () => bad });
  assert.equal(r.ok, false);
  assert.equal(fs.readFileSync(path.join(tmp, "news/articles.json"), "utf8"), before);
  assert.equal(read("meta/status.json").last_run.status, "failed_validation");
});
