// Small presentational building blocks shared by every page.
import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink, Info } from "lucide-react";
import { STATUS_LABEL, VERIFICATION_LABEL } from "@/lib/format";

export function PageHeader({ title, finding, children }: { title: string; finding?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-5">
      <p className="text-xs font-medium text-accent">{title}</p>
      {finding && <h1 className="mt-1 text-xl font-semibold leading-snug text-ink md:text-[26px] md:leading-tight">{finding}</h1>}
      {children && <div className="mt-2 max-w-3xl text-sm text-muted">{children}</div>}
    </header>
  );
}

export function Panel({ title, subtitle, right, children, className = "", id }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-lg border border-line bg-panel ${className}`}>
      {(title || right) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

const TONES = {
  neutral: "border-line-2 text-muted",
  accent: "border-accent/40 text-accent",
  good: "border-good/40 text-good",
  warn: "border-warn/50 text-warn",
  serious: "border-serious/50 text-serious",
  crit: "border-crit/60 text-crit",
} as const;

export function Badge({ children, tone = "neutral", title }: { children: ReactNode; tone?: keyof typeof TONES; title?: string }) {
  return <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-px text-[11px] leading-4 ${TONES[tone]}`}>{children}</span>;
}

export function TierBadge({ tier }: { tier: number }) {
  const label = tier === 1 ? "Tier 1 · official" : tier === 2 ? "Tier 2 · research" : "Tier 3 · media";
  return <Badge tone={tier === 1 ? "good" : "neutral"}>{label}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone = status === "provisional" || status === "estimate" ? "warn" : status === "projection" || status === "target" ? "accent" : status === "last_verified" ? "serious" : "neutral";
  return <Badge tone={tone}>{STATUS_LABEL[status] ?? status}</Badge>;
}

export function VerificationBadge({ v }: { v: string }) {
  const tone = v === "verified_official_document" || v === "official_source" ? "good" : v === "compiled_needs_check" ? "serious" : "neutral";
  return <Badge tone={tone}>{VERIFICATION_LABEL[v] ?? v}</Badge>;
}

export function SourceLink({ name, url, className = "" }: { name: string; url?: string | null; className?: string }) {
  if (!url) return <span className={`text-xs text-muted ${className}`}>{name}</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-start gap-1 text-xs text-accent hover:underline ${className}`}>
      <span>{name}</span>
      <ExternalLink aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
    </a>
  );
}

export function NotCollected({ children = "Not yet collected" }: { children?: ReactNode }) {
  return <span className="inline-flex items-center gap-1 text-xs italic text-faint"><Info className="h-3 w-3" aria-hidden />{children}</span>;
}

export function Callout({ children, tone = "accent", title }: { children: ReactNode; tone?: "accent" | "warn" | "crit"; title?: string }) {
  const c = tone === "warn" ? "border-warn/40 bg-warn/5" : tone === "crit" ? "border-crit/50 bg-crit/5" : "border-accent/30 bg-accent/5";
  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${c}`}>
      {title && <p className="mb-0.5 font-medium text-ink">{title}</p>}
      <div className="text-muted">{children}</div>
    </div>
  );
}

export function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-faint">{title}</h3>
      {items?.length ? (
        <ul className="space-y-1 text-sm text-ink/90">
          {items.map((t, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden />{t}</li>)}
        </ul>
      ) : <NotCollected />}
    </div>
  );
}

export function UnderDevelopment({ what }: { what: string }) {
  return <Callout tone="warn" title="Under development">{what}</Callout>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="text-accent hover:underline">{children}</Link>;
}
