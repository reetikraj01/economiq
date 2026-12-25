import test from "node:test";
import assert from "node:assert/strict";
import { canonicalUrl, articleId, assessArticle, isLowQuality, classify, jaccard, importanceScore } from "../scripts/lib/news-utils.mjs";

const art = (headline, url, pub) => ({ headline, article_url: url, publication_timestamp: pub, article_id: articleId(url) });

test("canonicalUrl removes tracking, www, amp and trailing slashes", () => {
  assert.equal(canonicalUrl("http://www.Example.com/a/b/?utm_source=x&id=3#top"), "https://example.com/a/b?id=3");
  assert.equal(canonicalUrl("https://example.com/story/amp/"), "https://example.com/story");
  assert.equal(articleId("https://www.example.com/x/"), articleId("https://example.com/x?utm_medium=rss"));
});

test("duplicate: same canonical URL", () => {
  const ex = [art("RBI hikes repo rate by 50 bp to 6%", "https://site.in/rbi-hike", "2026-12-04T05:00:00Z")];
  const r = assessArticle(art("Different headline", "https://www.site.in/rbi-hike/?utm_source=t", "2026-12-04T06:00:00Z"), ex, new Date("2026-12-04T08:00:00Z"));
  assert.equal(r.action, "duplicate");
});

test("duplicate: near-identical headline within 3 days from another site", () => {
  const ex = [art("RBI hikes repo rate by 50 bps to 6 per cent", "https://a.in/x", "2026-12-04T05:00:00Z")];
  const r = assessArticle(art("RBI hikes repo rate by 50 bps to 6 per cent", "https://b.in/y", "2026-12-05T05:00:00Z"), ex, new Date("2026-12-05T08:00:00Z"));
  assert.equal(r.action, "duplicate");
});

test("recycled: old publication date, or resembles an older archived story", () => {
  const now = new Date("2026-12-23T04:00:00Z");
  assert.equal(assessArticle(art("Fresh look at fertiliser subsidy reform debate", "https://a.in/old", "2026-12-01T00:00:00Z"), [], now).action, "recycled");
  const ex = [art("Government cuts wheat export curbs as stocks rise", "https://a.in/w1", "2026-10-01T00:00:00Z")];
  const r = assessArticle(art("Government cuts wheat export curbs as stocks rise again", "https://b.in/w2", "2026-12-22T00:00:00Z"), ex, now);
  assert.equal(r.action, "recycled");
});

test("new: genuinely new story", () => {
  const ex = [art("RBI hikes repo rate by 50 bps", "https://a.in/x", "2026-12-04T05:00:00Z")];
  assert.equal(assessArticle(art("Amul raises procurement price for farmers", "https://b.in/amul", "2026-12-22T05:00:00Z"), ex, new Date("2026-12-22T08:00:00Z")).action, "new");
});

test("clickbait and too-short headlines are rejected", () => {
  assert.equal(isLowQuality("You won't believe these 5 multibagger stocks!!"), true);
  assert.equal(isLowQuality("Short one"), true);
  assert.equal(isLowQuality("Wholesale inflation eases to 11.92% in November"), false);
});

test("classification finds category, sectors and companies", () => {
  const cos = [{ id: "amul-gcmmf", name: "Amul (GCMMF)", aliases: ["Amul", "GCMMF"] }];
  const c = classify("Amul raises milk procurement price for dairy farmers", cos);
  assert.ok(["agriculture", "fmcg"].includes(c.category));
  assert.ok(c.related_sectors.includes("dairy"));
  assert.deepEqual(c.related_companies, ["amul-gcmmf"]);
  assert.equal(classify("RBI repo rate decision and bank credit growth").category, "banking");
});

test("jaccard similarity bounds", () => {
  assert.equal(jaccard("the of and", "the of and"), 0); // stop words only -> 0
  assert.equal(jaccard("repo rate hike", "repo rate hike"), 1);
});

test("importance score favours recent, official, priority-sector stories", () => {
  const now = new Date("2026-12-23T06:00:00Z");
  const a = { headline: "RBI hikes repo rate", publication_timestamp: "2026-12-23T04:00:00Z", source_tier: 1, related_sectors: ["bfsi"] };
  const b = { headline: "Some tech launch", publication_timestamp: "2026-12-10T04:00:00Z", source_tier: 3, related_sectors: ["technology"] };
  assert.ok(importanceScore(a, { now }) > importanceScore(b, { now }));
  assert.ok(importanceScore(a, { now }) <= 100);
});
