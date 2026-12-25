import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseFeed } from "../scripts/lib/rss.mjs";

test("parses RSS 2.0 items, strips HTML, keeps missing dates as null", () => {
  const items = parseFeed(fs.readFileSync(new URL("./fixtures/sample-rss.xml", import.meta.url), "utf8"));
  assert.equal(items.length, 5);
  assert.equal(items[0].title, "RBI keeps repo rate unchanged at 6%, flags food inflation risks");
  assert.equal(items[0].publication, "2026-12-23T04:30:00.000Z");
  assert.ok(!items[0].description.includes("<p>"));
  assert.equal(items[3].publication, null);
});

test("parses Atom entries", () => {
  const items = parseFeed(fs.readFileSync(new URL("./fixtures/sample-atom.xml", import.meta.url), "utf8"));
  assert.equal(items.length, 1);
  assert.equal(items[0].link, "https://example-agri.in/kharif-1ae");
  assert.equal(items[0].publication, "2026-11-26T09:00:00.000Z");
});
