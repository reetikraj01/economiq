"use client";
// Manual refresh controls. A static site cannot start a GitHub workflow by itself without
// a secret token (which must never be put in a website), so this stores your repository
// address in this browser and gives you one-click links to the right GitHub pages.
import { useEffect, useState } from "react";
import { ExternalLink, Play } from "lucide-react";

const KEY = "economiq.repo.v1";

export function RepoSettings({ envRepo }: { envRepo: string }) {
  const [repo, setRepo] = useState(envRepo);
  const [draft, setDraft] = useState(envRepo);
  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v) { setRepo(v); setDraft(v); } } catch { /* ignore */ }
  }, []);
  const ok = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+$/.test(repo.replace(/\/$/, ""));
  const base = repo.replace(/\/$/, "");
  const links: [string, string][] = [
    ["Run the data update now (press “Run workflow”)", `${base}/actions/workflows/daily-update.yml`],
    ["See past runs and their logs", `${base}/actions`],
    ["Type new official figures into the inbox", `${base}/edit/main/data/inbox/observations.csv`],
    ["Edit the company / recruiter list", `${base}/edit/main/data/companies/companies.json`],
    ["Add a verified GD topic", `${base}/edit/main/data/gd-topics/topics.json`],
    ["Edit news feeds (sources)", `${base}/edit/main/data/sources/sources.json`],
  ];
  return (
    <div className="space-y-3">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const v = draft.trim().replace(/\/$/, ""); setRepo(v); try { localStorage.setItem(KEY, v); } catch { /* ignore */ } }}>
        <label htmlFor="repo-url" className="sr-only">GitHub repository address</label>
        <input id="repo-url" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://github.com/your-username/economiq" className="h-9 min-w-0 flex-1 rounded border border-line bg-bg px-2 text-ink placeholder:text-faint" />
        <button type="submit" className="h-9 rounded bg-accent/15 px-3 text-sm text-accent hover:bg-accent/25">Save</button>
      </form>
      {ok ? (
        <ul className="space-y-1.5">
          {links.map(([label, href], i) => (
            <li key={href}><a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline">{i === 0 ? <Play className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}{label}</a></li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted">Enter your repository address once (saved in this browser) to get one-click links for refreshing data and editing files.</p>}
    </div>
  );
}
