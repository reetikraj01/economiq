// Shared, dependency-free helpers for news records: canonical URLs, IDs,
// duplicate / recycled-story detection, keyword classification and scoring.
// Used by the daily collector, the briefing generator and the tests.
import crypto from "node:crypto";

// ---------- URLs and identifiers ----------
const TRACKING = /^(utm_|fbclid|gclid|mc_|ref$|ref_src|cmpid|from$|src$|ito$|amp$)/i;

export function canonicalUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    u.hash = "";
    u.hostname = u.hostname.toLowerCase().replace(/^www\.|^m\.|^amp\./, "");
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
    let p = u.pathname.replace(/\/amp\/?$/i, "/").replace(/\/+$/, "");
    if (p.startsWith("/amp/")) p = p.slice(4);
    u.pathname = p || "/";
    u.protocol = "https:";
    return u.toString().replace(/\/$/, "");
  } catch {
    return String(raw || "").trim();
  }
}

export function articleId(url) {
  return "a_" + crypto.createHash("sha1").update(canonicalUrl(url)).digest("hex").slice(0, 12);
}

// ---------- Headline similarity ----------
const STOP = new Set("a an the of to in on for and or at by with from as is are was were be its it this that into over after amid vs".split(" "));

export function normalizeHeadline(h) {
  return String(h || "")
    .toLowerCase()
    .replace(/&amp;/g, "&")
    .replace(/[“”"'’‘]/g, "")
    .replace(/[^a-z0-9.%₹$\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(h) {
  return new Set(normalizeHeadline(h).split(" ").filter((t) => t && !STOP.has(t)));
}

export function jaccard(a, b) {
  const A = a instanceof Set ? a : tokens(a);
  const B = b instanceof Set ? b : tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

const DAY = 86400000;

/**
 * Decide what to do with an incoming article given the existing archive.
 * Returns { action: "new" | "duplicate" | "recycled", reason, match_id }.
 *  - duplicate: same canonical URL, or a near-identical headline (>= 0.8) within 3 days
 *  - recycled:  published more than 7 days before collection, or a similar headline
 *               (>= 0.6) to an archived story more than 14 days older
 */
export function assessArticle(incoming, existing, now = new Date()) {
  const url = canonicalUrl(incoming.article_url);
  const t = tokens(incoming.headline);
  const pub = Date.parse(incoming.publication_timestamp);
  for (const e of existing) {
    if (canonicalUrl(e.article_url) === url) return { action: "duplicate", reason: "same canonical URL", match_id: e.article_id };
  }
  for (const e of existing) {
    const sim = jaccard(t, tokens(e.headline));
    const gap = Math.abs(pub - Date.parse(e.publication_timestamp)) / DAY;
    if (sim >= 0.8 && gap <= 3) return { action: "duplicate", reason: `near-identical headline (${sim.toFixed(2)})`, match_id: e.article_id };
    if (sim >= 0.6 && Number.isFinite(gap) && pub - Date.parse(e.publication_timestamp) > 14 * DAY)
      return { action: "recycled", reason: `resembles a story from ${e.publication_timestamp.slice(0, 10)} (${sim.toFixed(2)})`, match_id: e.article_id };
  }
  if (Number.isFinite(pub) && now.getTime() - pub > 7 * DAY)
    return { action: "recycled", reason: "published more than 7 days before collection", match_id: null };
  return { action: "new", reason: "", match_id: null };
}

// ---------- Quality filter ----------
const CLICKBAIT = [
  /you won'?t believe/i, /shocking/i, /\bviral\b/i, /!{2,}/, /\bhoroscope\b/i, /\bcheck (out )?(list|photos|pics)\b/i,
  /\bin pics\b/i, /\bweb ?story\b/i, /\bquiz\b/i, /\bcelebrity\b/i, /\bbollywood\b/i, /\bcricket\b/i, /\bipl\b/i,
  /\blottery\b/i, /\bstock(s)? to buy\b/i, /\bmultibagger\b/i, /\bhot stocks?\b/i, /\btarget price\b/i,
];
export function isLowQuality(headline) {
  const h = String(headline || "");
  if (h.trim().length < 25) return true;
  return CLICKBAIT.some((r) => r.test(h));
}

// ---------- Classification ----------
export const CATEGORIES = {
  macro: { label: "Macroeconomics", kw: ["gdp", "inflation", "cpi", "wpi", "iip", "industrial production", "pmi", "fiscal deficit", "economy", "economic growth", "gva", "monsoon", "forex reserves", "rupee", "current account"] },
  banking: { label: "Banking & finance", kw: ["rbi", "repo", "monetary policy", "bank", "nbfc", "credit growth", "deposit", "loan", "microfinance", "npa", "sebi", "insurance", "upi", "npci", "fintech", "bond yield", "g-sec"] },
  fmcg: { label: "FMCG", kw: ["fmcg", "hul", "hindustan unilever", "itc", "dabur", "marico", "britannia", "nestle", "godrej consumer", "tata consumer", "emami", "colgate", "volume growth", "rural demand", "consumer goods", "milk price", "amul", "mother dairy"] },
  agriculture: { label: "Agriculture", kw: ["agri", "farm", "farmer", "kharif", "rabi", "msp", "crop", "foodgrain", "fertiliser", "fertilizer", "pesticide", "seed", "dairy", "milk", "procurement", "mandi", "sowing", "wheat", "rice", "pulses", "oilseed", "sugarcane", "fpo", "cooperative", "monsoon", "irrigation", "fisheries", "poultry"] },
  pharma: { label: "Pharmaceuticals", kw: ["pharma", "drug", "usfda", "cdsco", "api ", "generic", "healthcare", "hospital", "medtech", "vaccine"] },
  retail: { label: "Retail", kw: ["retail", "reliance retail", "dmart", "store", "kirana", "mall", "same-store", "apparel retail"] },
  ecommerce: { label: "E-commerce", kw: ["e-commerce", "ecommerce", "flipkart", "amazon india", "meesho", "myntra", "online retail", "gmv"] },
  quick_commerce: { label: "Quick commerce", kw: ["quick commerce", "quick-commerce", "q-commerce", "blinkit", "zepto", "instamart", "dark store", "flipkart minutes", "bigbasket now", "jiomart"] },
  corporate: { label: "Corporate strategy", kw: ["acquisition", "merger", "stake", "ipo", "results", "q1 ", "q2 ", "q3 ", "q4 ", "profit", "revenue", "capex", "expansion", "plant", "ceo", "demerger", "fundrais"] },
  policy: { label: "Government policy", kw: ["cabinet", "ministry", "government", "scheme", "policy", "budget", "gst", "subsidy", "regulation", "notification", "pib", "pli", "minister"] },
  international: { label: "International business", kw: ["us ", "china", "tariff", "fed ", "global", "west asia", "crude", "brent", "opec", "fta", "trade deal", "imf", "world bank"] },
  technology: { label: "Technology", kw: ["ai ", "artificial intelligence", "tech", "software", "it services", "semiconductor", "data centre", "digital", "startup"] },
  employment: { label: "Employment", kw: ["jobs", "employment", "unemployment", "hiring", "layoff", "plfs", "labour", "epfo", "workforce"] },
  trade: { label: "Trade", kw: ["export", "import", "trade deficit", "trade surplus", "merchandise", "shipment", "dgft"] },
};

export const SECTORS = {
  bfsi: ["bank", "rbi", "repo", "nbfc", "credit", "deposit", "insurance", "microfinance", "fintech", "upi", "npci", "loan", "mutual fund"],
  fmcg: ["fmcg", "consumer goods", "hul", "hindustan unilever", "itc", "dabur", "marico", "britannia", "nestle", "godrej consumer", "tata consumer", "emami", "colgate", "rural demand", "volume growth"],
  pharma: ["pharma", "drug", "usfda", "generic", "api "],
  healthcare: ["hospital", "healthcare", "diagnostic", "medtech", "health insurance"],
  agri: ["agri", "farm", "kharif", "rabi", "msp", "crop", "foodgrain", "fertiliser", "fertilizer", "seed", "pesticide", "monsoon", "mandi", "procurement", "sowing", "wheat", "rice", "pulses", "oilseed", "fpo"],
  dairy: ["dairy", "milk", "amul", "gcmmf", "nddb", "mother dairy", "banas", "ghee", "paneer", "procurement price"],
  food_processing: ["food processing", "packaged food", "edible oil", "sugar", "ethanol", "cold chain", "warehous", "flour", "snack"],
  retail: ["retail", "kirana", "store", "reliance retail", "dmart", "mall"],
  ecommerce: ["e-commerce", "ecommerce", "flipkart", "amazon", "meesho", "gmv", "online"],
  quick_commerce: ["quick commerce", "quick-commerce", "blinkit", "zepto", "instamart", "dark store", "flipkart minutes"],
  automobile: ["auto", "vehicle", "car sales", "two-wheeler", "tractor", "ev ", "maruti", "suzuki", "tata motors", "mahindra"],
  manufacturing: ["manufacturing", "factory", "iip", "pmi", "industrial", "steel", "cement", "capital goods", "pli"],
  energy: ["oil", "crude", "fuel", "power", "electricity", "lpg", "renewable", "solar", "bpcl", "ongc", "coal", "gas"],
  infrastructure: ["infrastructure", "construction", "road", "railway", "port", "capex", "highway", "housing"],
  technology: ["it services", "software", "tech", "ai ", "semiconductor", "data centre", "digital"],
  telecom: ["telecom", "5g", "jio", "airtel", "vodafone", "spectrum", "trai"],
  consulting: ["consulting", "deloitte", "ey ", "kpmg", "pwc", "grant thornton", "advisory"],
  csr_development: ["csr", "ngo", "development sector", "livelihood", "self-help group", "shg", "nrlm", "mgnrega", "social enterprise", "rural development"],
};

function hits(text, kws) {
  let n = 0;
  for (const k of kws) if (text.includes(k)) n++;
  return n;
}

export function classify(text, companies = []) {
  const t = " " + String(text || "").toLowerCase() + " ";
  const catScores = Object.entries(CATEGORIES).map(([id, c]) => [id, hits(t, c.kw)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const category = catScores.length ? catScores[0][0] : "macro";
  const related_sectors = Object.entries(SECTORS).map(([id, kw]) => [id, hits(t, kw)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id);
  const related_companies = companies
    .filter((c) => [c.name, ...(c.aliases || [])].some((a) => a && a.length > 2 && t.includes(a.toLowerCase())))
    .map((c) => c.id);
  return { category, related_sectors, related_companies };
}

// ---------- Importance score (0–100) ----------
const PRIORITY_SECTORS = new Set(["bfsi", "fmcg", "agri", "dairy", "quick_commerce", "retail", "food_processing"]);
const KEY_TERMS = ["rbi", "repo", "inflation", "gdp", "msp", "monsoon", "budget", "fiscal deficit", "rupee", "kharif", "rabi", "results", "trade deficit"];

export function importanceScore(a, { now = new Date(), recruiterIds = new Set() } = {}) {
  let s = a.source_tier === 1 ? 30 : a.source_tier === 2 ? 22 : 16;
  const text = (a.headline + " " + (a.summary || "")).toLowerCase();
  s += Math.min(15, hits(text, KEY_TERMS) * 5);
  if ((a.related_sectors || []).some((x) => PRIORITY_SECTORS.has(x))) s += 15;
  if ((a.related_companies || []).some((id) => recruiterIds.has(id))) s += 10;
  const ageH = (now.getTime() - Date.parse(a.publication_timestamp)) / 3600000;
  if (ageH <= 24) s += 20;
  else if (ageH <= 72) s += 12;
  else if (ageH <= 168) s += 6;
  if (a.is_recycled) s -= 15;
  return Math.max(0, Math.min(100, Math.round(s)));
}

export function stripHtml(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function truncate(s, n = 280) {
  const t = String(s || "");
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}
