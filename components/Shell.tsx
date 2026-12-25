"use client";
// App frame: sidebar navigation (drawer on mobile) and the top bar with global search.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  LayoutDashboard, Landmark, Percent, ShoppingBasket, Store, Wheat, Factory, Building2, Newspaper, MessagesSquare,
  Archive, Search, Settings, Menu, X, GraduationCap,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/economy/", label: "Indian Economy", icon: Landmark },
  { href: "/monetary-policy/", label: "Inflation & Monetary Policy", icon: Percent },
  { href: "/consumer-fmcg/", label: "Consumer & FMCG", icon: ShoppingBasket },
  { href: "/retail-quick-commerce/", label: "Retail & Quick Commerce", icon: Store },
  { href: "/agriculture/", label: "Agriculture & Agribusiness", icon: Wheat },
  { href: "/sectors/", label: "Sector Intelligence", icon: Factory },
  { href: "/companies/", label: "Corporate Intelligence", icon: Building2 },
  { href: "/news/", label: "Business Newsroom", icon: Newspaper },
  { href: "/gd/", label: "GD Intelligence", icon: MessagesSquare },
  { href: "/archive/", label: "Economic Data Archive", icon: Archive },
  { href: "/research/", label: "Research Explorer", icon: Search },
  { href: "/sources/", label: "Sources & Settings", icon: Settings },
];

export function Shell({ children, asOf, warning }: { children: ReactNode; asOf: string; warning: boolean }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => setOpen(false), [pathname]);
  // Works at the site root and when the site is hosted inside a sub-folder.
  const path = pathname.replace(/\/index\.html$/, "/");
  const current = path.includes("/indicators/") ? null : (NAV.slice(1).find((n) => path.includes(n.href))?.href ?? "/");
  const active = (href: string) => href === current;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    const target = `/research/?q=${encodeURIComponent(q.trim())}`;
    const nav = (window as unknown as { __econNav?: (p: string) => void }).__econNav; // set only in the portable hosted copy
    if (nav) nav(target);
    else router.push(target);
  }

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-0.5 p-2">
      {NAV.map(({ href, label, icon: Icon }, i) => (
        <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
          className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] ${active(href) ? "bg-panel-2 text-ink" : "text-muted hover:bg-panel-2/60 hover:text-ink"}`}>
          <span className="num w-4 text-[10px] text-faint">{String(i + 1).padStart(2, "0")}</span>
          <Icon className={`h-4 w-4 shrink-0 ${active(href) ? "text-accent" : ""}`} aria-hidden />
          <span className="truncate">{label}</span>
        </Link>
      ))}
      <Link href="/indicators/" aria-current={path.includes("/indicators/") ? "page" : undefined}
        className={`mt-2 flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-[13px] ${path.includes("/indicators/") ? "border-accent/50 bg-accent/10 text-ink" : "border-line text-muted hover:border-accent/40 hover:text-ink"}`}>
        <GraduationCap className="h-4 w-4 shrink-0 text-accent" aria-hidden />
        <span className="truncate">What the numbers mean</span>
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen md:grid md:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-panel md:flex">
        <Brand />
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <p className="border-t border-line px-4 py-3 text-[11px] leading-4 text-faint">Personal research terminal. Public data only. Not investment advice.</p>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 overflow-y-auto border-r border-line bg-panel">
            <div className="flex items-center justify-between pr-2"><Brand /><button onClick={() => setOpen(false)} className="rounded p-2 text-muted" aria-label="Close menu"><X className="h-5 w-5" /></button></div>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-bg/95 px-3 py-2 backdrop-blur md:px-6">
          <button className="rounded p-2 text-muted md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <span className="font-semibold tracking-wide text-ink md:hidden">ECONOMIQ</span>
          <form onSubmit={submit} role="search" className="ml-auto flex w-full max-w-md items-center gap-2 rounded-md border border-line bg-panel px-2.5 md:ml-0">
            <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden />
            <input id="global-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search indicators, news, companies, GD topics…"
              className="h-9 w-full bg-transparent text-ink placeholder:text-faint focus:outline-none" aria-label="Search everything" />
          </form>
          <Link href="/sources/" className={`ml-auto hidden items-center gap-2 rounded border px-2 py-1 text-xs md:flex ${warning ? "border-warn/50 text-warn" : "border-line text-muted"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${warning ? "bg-warn" : "bg-good"}`} aria-hidden />
            Data as of <span className="num">{asOf}</span>
          </Link>
        </header>
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-3 py-5 md:px-6 md:py-6">{children}</main>
        <footer className="border-t border-line px-6 py-4 text-xs text-faint">
          ECONOMIQ · India Economic & Corporate Intelligence Terminal · Every figure links to its source; values are never estimated by the app. AI-generated content is labelled.
        </footer>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="block px-4 py-4">
      <span className="text-[15px] font-semibold tracking-[0.18em] text-ink">ECONOMIQ</span>
      <span className="mt-0.5 block text-[11px] text-faint">India Economic & Corporate Intelligence</span>
    </Link>
  );
}
