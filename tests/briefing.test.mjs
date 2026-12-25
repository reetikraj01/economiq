import test from "node:test";
import assert from "node:assert/strict";
import { buildBriefing } from "../scripts/lib/briefing.mjs";

const mk = (i, hoursAgo, category = "macro") => ({ article_id: "a" + i, headline: `Story ${i} about inflation and RBI`, publisher: "P", article_url: "https://x.in/" + i, publication_timestamp: new Date(Date.parse("2026-12-23T06:00:00Z") - hoursAgo * 3600000).toISOString(), category, summary: "s", business_implications: "b", related_sectors: ["bfsi"], source_tier: 1 });

test("uses the last 24h when it has at least five items, max 10, max 3 per category", () => {
  const arts = [...Array(12)].map((_, i) => mk(i, 2, ["macro", "banking", "fmcg", "agriculture"][i % 4]));
  const b = buildBriefing(arts, { now: new Date("2026-12-23T06:00:00Z") });
  assert.equal(b.window_days, 1);
  assert.equal(b.items.length, 10);
  const perCat = {};
  for (const it of b.items) perCat[it.category] = (perCat[it.category] || 0) + 1;
  assert.ok(Object.values(perCat).every((n) => n <= 3));
});

test("widens the window and marks older items instead of presenting them as new", () => {
  const arts = [mk(1, 2), ...[2, 3, 4, 5, 6].map((i) => mk(i, 24 * 10, "fmcg")), mk(7, 24 * 12, "agriculture")];
  const b = buildBriefing(arts, { now: new Date("2026-12-23T06:00:00Z") });
  assert.equal(b.window_days, 31);
  assert.ok(b.items.some((i) => i.older_than_24h));
  assert.ok(b.items.some((i) => !i.older_than_24h));
});
