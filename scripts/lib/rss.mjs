// Fetch and parse RSS 2.0 / Atom feeds into plain items.
import { XMLParser } from "fast-xml-parser";
import { stripHtml } from "./news-utils.mjs";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text", trimValues: true });

const text = (v) => {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return text(v[0]);
  return String(v["#text"] ?? v["@_href"] ?? "");
};

function toDate(s) {
  if (!s) return null;
  const d = new Date(String(s).trim());
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Parse feed XML. Items without a parseable date keep publication: null (the collector drops them). */
export function parseFeed(xml) {
  const doc = parser.parse(xml);
  const items = [];
  const channel = doc?.rss?.channel || doc?.["rdf:RDF"];
  if (channel) {
    const list = [].concat(channel.item || doc?.["rdf:RDF"]?.item || []);
    for (const it of list) {
      items.push({
        title: stripHtml(text(it.title)),
        link: text(it.link) || text(it.guid),
        publication: toDate(text(it.pubDate) || text(it["dc:date"]) || text(it.published)),
        description: stripHtml(text(it.description) || text(it["content:encoded"])),
      });
    }
    return items;
  }
  const feed = doc?.feed;
  if (feed) {
    for (const e of [].concat(feed.entry || [])) {
      const links = [].concat(e.link || []);
      const alt = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") || links[0];
      items.push({
        title: stripHtml(text(e.title)),
        link: alt ? alt["@_href"] || text(alt) : "",
        publication: toDate(text(e.published) || text(e.updated)),
        description: stripHtml(text(e.summary) || text(e.content)),
      });
    }
  }
  return items;
}

export async function fetchFeed(url, { timeoutMs = 20000, userAgent } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { "user-agent": userAgent || "ECONOMIQ/1.0 (personal research dashboard; reads public RSS once a day)", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new Error("response is not an RSS/Atom feed");
    return parseFeed(xml);
  } finally {
    clearTimeout(t);
  }
}
