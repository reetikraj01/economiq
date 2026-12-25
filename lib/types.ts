// Shared TypeScript types mirroring the JSON files in /data.
export type Frequency = "daily" | "weekly" | "fortnightly" | "monthly" | "quarterly" | "annual" | "seasonal" | "per-policy";

export interface Indicator {
  indicator_id: string;
  indicator_name: string;
  category: string;
  unit: string;
  frequency: Frequency;
  official_source_name: string;
  official_source_url: string;
  interpretation: string;
  snapshot?: boolean;
  short?: string;
  target_band?: [number, number];
  target?: number;
  modules?: string[];
  observation_kind?: string;
  compare?: "yoy";
  decimals?: number;
}

export interface Observation {
  observation_id: string;
  indicator_id: string;
  indicator_name: string;
  value: number;
  unit: string;
  reference_period: string;
  period_start: string;
  publication_date: string | null;
  collection_timestamp: string;
  source_name: string;
  source_url: string;
  source_tier: 1 | 2 | 3;
  frequency: Frequency;
  observation_status: string;
  previous_value: number | null;
  revision_status: "original" | "revision";
  verification_status: string;
  notes: string;
}

export interface IndicatorSummary {
  indicator: Indicator;
  series: Observation[]; // one per period (latest revision), oldest → newest
  history: Observation[]; // every stored row, including superseded revisions
  latest: Observation | null;
  previous: Observation | null;
  yearAgo: Observation | null;
  change: number | null; // latest − previous
  yoyChange: number | null; // latest − year-ago (same unit)
}

export interface Article {
  article_id: string;
  headline: string;
  publisher: string;
  article_url: string;
  publication_timestamp: string;
  publication_time_precision?: string;
  collection_timestamp: string;
  category: string;
  summary: string;
  summary_origin?: string;
  key_figures: string[];
  business_implications: string;
  implications_origin?: string;
  related_companies: string[];
  related_sectors: string[];
  importance_score: number;
  verification_status: string;
  source_tier: number;
  origin: string;
  is_recycled: boolean;
  recycled_reason: string;
}

export interface Decision {
  id: string;
  meeting: string;
  announcement_date: string;
  repo_before: number;
  repo_after: number;
  change_bps: number;
  stance: string;
  vote: string;
  sdf_after: number;
  msf_after: number;
  reasoning: string;
  inflation_outlook: string;
  growth_outlook: string;
  impact_borrowers: string;
  impact_banks: string;
  impact_consumption_investment: string;
  source_name: string;
  source_url: string;
  verification_status: string;
  next_meeting?: string;
}

export interface Company {
  id: string;
  name: string;
  aliases: string[];
  sector: string;
  listing: string;
  ownership: string;
  business_model: string;
  products: string;
  revenue_sources: string;
  market_position: string;
  competitors: string[];
  challenges: string;
  regulatory_exposure: string;
  gd_themes: string[];
  ir_url: string | null;
  recruitment: { status: "documented_2023_25" | "not_in_brief" | "user_added"; note: string };
  latest_results: unknown;
  profile_basis: string;
}

export interface KeyMetric {
  label: string;
  value: string;
  type: string;
  source_name: string;
  source_url: string;
  publication_date?: string;
  horizon?: string;
  methodology?: string;
}

export interface Sector {
  id: string;
  name: string;
  priority: number;
  overview: string;
  market_size: KeyMetric[];
  growth_projections: KeyMetric[];
  key_metrics: KeyMetric[];
  demand_drivers: string[];
  supply_side: string[];
  competitive_landscape: string;
  major_companies: string[];
  regulatory_environment: string[];
  challenges: string[];
  opportunities: string[];
  outlook: string;
  gd_topics: string[];
  indicators: string[];
}

export interface GdStat { text: string; source_name: string; source_url: string }
export interface GdTopic {
  id: string;
  title: string;
  category: string;
  provenance: "verified_company_gd" | "verified_admission_gd" | "general_theme" | "ai_generated_practice";
  provenance_note: string;
  created_date: string;
  background: string;
  why_now: string;
  statistics: GdStat[];
  arguments_for: string[];
  arguments_against: string[];
  stakeholders: string[];
  business_implications: string[];
  rural_implications: string[];
  balanced_conclusion: string;
  related_sectors: string[];
  source_url?: string;
  source_reference?: string;
}

export interface Source {
  id: string;
  name: string;
  tier: 1 | 2 | 3;
  type: string;
  homepage: string;
  feed_url: string | null;
  enabled: boolean;
  used_for: string[];
  access_notes: string;
  url_verified: boolean;
}

export interface SourceHealth {
  id: string;
  name: string;
  status: string;
  last_attempt: string | null;
  last_success: string | null;
  items_fetched: number;
  new_items: number;
  error: string | null;
  duplicates?: number;
  low_quality_dropped?: number;
  no_date_dropped?: number;
}

export interface Status {
  last_successful_collection: string;
  last_collection_mode: string;
  last_collection_note?: string;
  last_run: { started: string; finished: string; trigger: string; status: string; run_url?: string };
  failed_source_count: number;
  new_articles: number;
  updated_indicators: number;
  warnings: string[];
}

export interface BriefingItem {
  article_id: string;
  headline: string;
  publication_timestamp: string;
  source: string;
  category: string;
  category_label: string;
  summary: string;
  business_significance: string;
  sector: string | null;
  link: string;
  importance_score: number;
  older_than_24h: boolean;
}
export interface Briefing { briefing_date: string; generated_at: string; window_days: number; window_note: string; items: BriefingItem[] }

// ── Indicator explainers: data/explainers/<indicator_id>.json ──
export type EvidenceKind = "observed" | "rbi_view" | "rule" | "past_cycle" | "research";
export interface ExplainerEvidence { id: string; kind: EvidenceKind; text: string; source_name: string; source_url: string; when: string }
export interface ImpactItem { text: string; type: "observed" | "expected"; ev?: string[] }
export interface WorkedRow { segment: "overall" | "rural" | "urban"; label: string; cells: string[]; note?: string; calc?: Record<string, unknown> & { type: string; expect: number[] } }
export interface Explainer {
  schema_version: number;
  indicator_id: string;
  depth: "full" | "basic";
  last_reviewed: string;
  ai_assisted?: boolean;
  what_it_is: string;
  analogy?: string;
  how_it_works?: string[];
  how_to_read: string[];
  why_it_matters?: string;
  reading?: { value: number; period: string; headline: string; text: string };
  impact?: { overall: ImpactItem[]; rural: ImpactItem[]; urban: ImpactItem[] };
  evidence?: ExplainerEvidence[];
  worked_example?: { title: string; intro: string; columns: string[]; rows: WorkedRow[]; takeaway: string };
  gd_lines?: string[];
  caveats?: string[];
  related: string[];
}
