import test from "node:test";
import assert from "node:assert/strict";
import { checkItems, normUrl, parseJsonArray, headlineSimilarity, buildPrompt, istDate, addDays } from "../lib/newsdesk-core.ts";

const base = { headline: "RBI raises repo rate by 50 bps to 6%", publisher: "Business Standard", url: "https://www.business-standard.com/economy/news/rbi-hike-123?utm_source=x", published: "2026-12-24", category: "banking", summary: "RBI raised rates. Inflation is high.", importance: 5 };
const opts = { sources: ["https://business-standard.com/economy/news/rbi-hike-123/"], from: "2026-12-22", to: "2026-12-25", existing: [], now: "2026-12-25T10:00:00Z" };

test("URL normalisation ignores www, query, hash and trailing slash", () => {
  assert.equal(normUrl("https://www.Example.com/a/b/?x=1#y"), normUrl("https://example.com/a/b"));
  assert.equal(normUrl("not a url"), "");
});

test("JSON array is found in a bare reply, a code fence, or surrounding text", () => {
  assert.equal(parseJsonArray('[{"a":1}]').length, 1);
  assert.equal(parseJsonArray('Here:\n```json\n[{"a":1},{"a":2}]\n```').length, 2);
  assert.equal(parseJsonArray('Sure. [{"a":1}] Done.').length, 1);
  assert.equal(parseJsonArray('{"items":[{"a":1}]}').length, 1);
  assert.equal(parseJsonArray("no json here"), null);
});

test("a valid story whose link came from the search results is kept", () => {
  const r = checkItems([base], opts);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].importance, 5);
  assert.equal(r.dropped.length, 0);
});

test("stories with invented links, bad dates, old dates or unknown categories are dropped", () => {
  const r = checkItems([
    { ...base, url: "https://madeup.example/story" },
    { ...base, url: "http://business-standard.com/economy/news/rbi-hike-123" },
    { ...base, published: "24 Dec" },
    { ...base, published: "2026-11-01" },
    { ...base, category: "gossip" },
    { ...base, summary: "" },
  ], opts);
  assert.equal(r.items.length, 0);
  assert.deepEqual(r.dropped.map((d) => d.reason.split(" ")[0]), ["link", "link", "no", "published", "unknown", "no"]);
});

test("duplicates of saved stories are dropped by link and by near-identical headline", () => {
  const first = checkItems([base], opts).items;
  const again = checkItems([base, { ...base, url: "https://business-standard.com/other", headline: "RBI raises repo rate by 50 bps to 6 per cent" }], { ...opts, sources: [...opts.sources, "https://business-standard.com/other"], existing: first });
  assert.equal(again.items.length, 0);
  assert.ok(headlineSimilarity("RBI raises repo rate by 50 bps to 6%", "RBI raises repo rate by 50 bps to 6 per cent") >= 0.75);
});

test("prompt names the date window, the JSON shape and the no-invention rule", () => {
  const p = buildPrompt({ today: "2026-12-25", from: "2026-12-23", to: "2026-12-25", count: 12, focus: [], recentHeadlines: ["Old story"] });
  assert.match(p, /between 2026-12-23 and 2026-12-25/);
  assert.match(p, /Old story/);
  assert.match(p, /Do not invent anything/);
});

test("India date helpers", () => {
  assert.equal(istDate(new Date("2026-12-24T20:00:00Z")), "2026-12-25");
  assert.equal(addDays("2026-12-25", -3), "2026-12-22");
});
