# ECONOMIQ – India Economic & Corporate Intelligence Terminal

A personal research website that tracks Indian economic indicators, RBI policy, FMCG,
agribusiness, quick commerce, companies, business news and group-discussion (GD) topics –
built for MBA (Agribusiness) placement preparation at TSU/IRMA.

**Cost: ₹0.** No paid APIs, no AI keys, no database server. Everything runs on free
GitHub + Vercel (or GitHub Pages). The optional *live news desk* works only in the copy hosted
inside Claude, where it uses your own Claude plan (see "News" below); the rest never needs it.

---

## 1. What is in this folder

| Folder / file | What it is |
|---|---|
| `app/` | The 13 website pages (Next.js). You rarely need to touch these. |
| `components/`, `lib/` | Building blocks for the pages. |
| `data/` | **The database.** Plain JSON/CSV files – the only thing that changes day to day. |
| `scripts/` | The daily collector, data validator and importer (Node.js, no extra services). |
| `tests/` | Automatic checks (`npm test`). |
| `.github/workflows/daily-update.yml` | The 09:00 IST daily job. |
| `.github/workflows/deploy-pages.yml` | Optional GitHub Pages deploy (off by default). |

### The data files

```
data/
  indicators/registry.json      list of every indicator (name, unit, frequency, official source)
  inflation/ gdp/ industry/ employment/ fiscal/ external/ monetary-policy/ agriculture/
                observations.json  one row per published number – append-only history
  monetary-policy/decisions.json   every RBI policy decision with reasoning and impact
  companies/companies.json         company / recruiter database
  companies/recruitment-context.json   2023–25 placement distribution (from your brief)
  sectors/sectors.json             18 sector research pages
  news/articles.json               news archive
  gd-topics/topics.json            GD topics, labelled by provenance
  sources/sources.json             source registry (tiers, RSS feeds)
  daily-briefings/                 one briefing per day + latest.json
  retail/quick-commerce.json       platform comparison (with "not disclosed" cells)
  consumption/fmcg-results.json    FMCG company results tracker
  agriculture/msp-rabi-2027-28.json, agriculture/dairy.json
  explainers/<indicator_id>.json   "what this number means" – one file per indicator
  inbox/observations.csv           ← type new official numbers here
  meta/status.json, meta/source-health.json   freshness + source health (written by the collector)
```

Every observation records: `indicator_id, indicator_name, value, unit, reference_period,
publication_date, collection_timestamp, source_name, source_url, frequency,
observation_status, previous_value, revision_status` (+ `source_tier`, `verification_status`, `notes`).
Every news record records: `article_id, headline, publisher, article_url,
publication_timestamp, collection_timestamp, category, summary, related_companies,
related_sectors, importance_score, verification_status`.

---

## 2. Put it online (one-time, about 15 minutes)

You need two free accounts: **GitHub** (github.com) and **Vercel** (vercel.com – sign up *with* GitHub).
You never paste a password or key into chat or into this code.

### Step A – put the project on GitHub
1. On github.com click **New repository**. Name it `economiq`. Choose **Public** (needed for free GitHub Pages; Vercel works with Private too). Don't add a README. Click **Create**.
2. Upload the code – pick one way:
   * **If you are working with Claude:** connect GitHub in claude.ai (Settings → Connectors → GitHub) and ask Claude to push the project to your new `economiq` repo.
   * **GitHub Desktop (no command line, handles everything):** install it from desktop.github.com and sign in. Unzip `economiq.zip`. **File → Add local repository →** choose the folder → when it says it is not a repository, click **create a repository** → **Create repository** → **Publish repository** (untick "Keep this code private" if you want Public). This uploads all ~210 files including the hidden `.github` folder.
   * **Browser upload:** on the repo page click **uploading an existing file**. GitHub accepts at most 100 files per upload, so drag in folders in two or three batches (e.g. `data` first, then the rest), committing each time. Include the hidden `.github` folder (Mac: `Cmd+Shift+.` shows it; Windows: View → Hidden items). If it will not upload, use **Add file → Create new file**, name it `.github/workflows/daily-update.yml` and paste its contents.

### Step B – let the daily job save data
1. Repo → **Settings → Actions → General → Workflow permissions** → choose **Read and write permissions** → **Save**.

### Step C – deploy on Vercel (free Hobby plan)
1. vercel.com → **Add New… → Project** → pick the `economiq` repo → **Deploy**. Vercel detects Next.js automatically; no settings needed.
2. After a minute you get a live address like `https://economiq-yourname.vercel.app`. That is your dashboard.
3. Every time the daily job commits new data, Vercel rebuilds the site automatically.

> **Private repo + Vercel Hobby:** Vercel may refuse to deploy commits made by the bot. Fix:
> repo **Settings → Secrets and variables → Actions → Variables** → add `ECONOMIQ_GIT_NAME` = your GitHub username and `ECONOMIQ_GIT_EMAIL` = the email on your GitHub account. The workflow then commits as you.

### Step D – check the automation
1. Repo → **Actions** tab → **Daily data update** → **Run workflow**.
2. Wait 2–4 minutes. A green tick = it worked. Open your site → **Sources & Settings** to see which news feeds responded (the first run is the real test of each feed address).
3. From then on it runs every day just before 09:00 IST. GitHub starts scheduled jobs on a best-effort basis – sometimes late, and on busy days it can skip one – so two backup times (11:17 and 16:43 IST) run only if that day's update has not happened yet. You can always press **Run workflow** to update immediately; the dashboard shows the actual run time.
4. On the website, open **Sources & Settings → Manual refresh**, paste your repo address once, and you get one-click links to run the update or edit files.

**Alternative: GitHub Pages instead of Vercel.** Settings → Pages → Source: *GitHub Actions*; then Settings → Secrets and variables → Actions → Variables → add `ENABLE_GITHUB_PAGES` = `true`. Your site appears at `https://<username>.github.io/economiq/`.

---

## 3. Everyday use – how to keep it current

### News – automatic
The daily job reads the RSS feeds in `data/sources/sources.json`, drops clickbait and undated
items, removes duplicates (same link or near-identical headline), flags old stories
re-published as **recycled**, tags category / sector / company, scores importance and builds
the **daily briefing**. If a feed fails, the others still run and the failure shows on
*Sources & Settings*. To add or switch off a feed, edit `sources.json` (`"enabled": false`).

### Official numbers – you type them in (2 minutes per release)
Government sites (MoSPI, RBI, CGA) publish PDFs rather than clean feeds, so the reliable free
method is: read the press release, then add one line per number to
`data/inbox/observations.csv` (GitHub → the file → pencil icon → add a line → Commit).
The next run validates it and appends it to the history. Example line:

```
cpi_combined_yoy,5.92,Dec 2026,2026-12-01,2027-01-12,MoSPI – CPI press release Dec 2026,https://www.mospi.gov.in/,provisional,1,
```

Indicator IDs are listed in `data/indicators/registry.json` (and in the Archive page). See
`data/inbox/README.md` for the column guide. **Release calendar to watch:** CPI ~12th, WPI ~14th,
trade ~15th, PLFS ~15th, IIP ~28th, fiscal (CGA) last working day, GDP end of Feb/May/Aug/Nov,
RBI policy every two months (next: 3–5 Feb 2027), forex reserves every Friday.

### Revisions
If you enter a different value for a period that already exists, it is stored as a **revision**:
the old value stays in history and a data-quality warning appears. Nothing is ever overwritten.

### News – two ways
* **News archive (automatic, GitHub version).** Every morning the daily job reads the news feeds in
  `data/sources/sources.json`, removes duplicates, recycled and undated stories, sorts them by topic
  and rebuilds the daily briefing. Only headlines, short descriptions, dates and links are kept.
  RBI and Business Standard feeds were checked on 25 Dec 2026; the others could not be checked from
  the build machine – after the first run, **Sources & Settings** shows which ones work.
* **Live GD/PI news desk (Claude-hosted copy only).** On the News page, *Fetch latest news* asks
  Claude to search the web and returns ~12 important stories, each with a summary, key figures, why
  it matters, a **GD angle** and a likely **PI question**. A story is saved only if its link came from
  the search results, its date is in the chosen period and it is not already saved; saved stories
  build up day by day in the artifact's own database and also appear on the Overview page. It uses
  your Claude plan (Claude asks you to allow it the first time) and needs no keys. On Vercel or
  GitHub Pages the desk simply explains this and the archive is used instead.

### Indicator explainers (the "What the numbers mean" pages)
Click any snapshot tile, indicator name or the **explain** link in a table to open
`/indicators/<indicator_id>/`. 20 key indicators have a **full** explainer: definition, what the
current level means, impact on the economy as a whole and on rural and urban India (each point
marked *Already visible* or *Expected*), numbered evidence with sources, a worked rupee example,
GD-ready lines and caveats. The other 46 have a **basic** explainer (definition, how to read it).

* The text lives in `data/explainers/<indicator_id>.json`. Edit it like any other data file.
* Each full explainer stores the value it was written for (`reading.value` and `reading.period`).
  When a newer number arrives, the page automatically shows a yellow *Newer data has arrived*
  warning until you update the `reading` section – so old analysis is never presented as current.
* Worked examples store their inputs (`calc`) and the numbers shown (`calc.expect`). The validator
  re-does the arithmetic (EMI, interest, % change…) and fails if they don't match.
* An *Already visible* impact must point to at least one evidence item, and every evidence item
  needs a `source_url` and a `when` date – otherwise validation fails.
* To upgrade a basic explainer to full, copy the structure of `repo_rate.json`.

### Companies, sectors, GD topics
* Add/remove recruiters in your browser on **Corporate Intelligence** (saved locally), then use
  **Export** to paste them into `data/companies/companies.json` permanently.
* Add a quarter's results to `data/consumption/fmcg-results.json` from the company's results release.
* Add a **verified** GD topic to `data/gd-topics/topics.json` only with a source
  (`source_url` or `source_reference`) – the validator rejects it otherwise.

---

## 4. Rules the code enforces

1. Every statistic needs a source URL and a reference period; every article a publication date.
2. Missing values are never invented – they show as *Not yet collected* / *Not disclosed*.
3. History is append-only: the validator compares with the last commit and fails if any old
   observation was deleted or changed.
4. Estimates, projections and targets are labelled; AI-generated GD topics must say they are not
   verified topics.
5. If collection or validation fails, the workflow **does not commit data** – the website keeps
   the last good dataset and shows a warning.
6. Only RSS headlines, short descriptions and links are stored (no article scraping).
7. No secrets anywhere: the website is read-only public data.
8. Explainers: every *Already visible* claim cites evidence with a source; worked-example
   arithmetic is re-checked; analysis is labelled AI-assisted and dated, and goes stale visibly.

---

## 5. Working on your computer (optional)

Install Node.js 22 (nodejs.org), then in the folder:

```bash
npm install          # once
npm run dev          # open http://localhost:3000
npm test             # run the 24 automatic checks
npm run validate     # check every data file
npm run collect      # run the collector yourself (needs internet)
npm run build        # produce the static site in out/
```

## 6. Fixing problems (ask Claude / ChatGPT with the error text)

| You see | Likely cause | Fix |
|---|---|---|
| Red ✗ on the Actions run, step "Validate" | A bad line in the inbox or a hand-edited JSON file | Open the run log; it names the file and row. Fix it and run again. |
| Step "Commit" fails with 403 | Workflow lacks write permission | Step B above. |
| A feed shows `error` on Sources page | Feed address changed or site blocks bots | Find the site's current RSS link, update `feed_url`, or set `enabled: false`. |
| Vercel "deployment blocked" | Private repo, bot author | Add `ECONOMIQ_GIT_NAME` / `ECONOMIQ_GIT_EMAIL` variables (Step C note). |
| Dashboard says data is old | Workflow not running | Actions tab → check it is enabled; GitHub pauses schedules after 60 days without repo activity – any commit re-enables. |

## 7. Moving to a database later
Pages read data only through `lib/data.ts`. To switch to a database (e.g. free Supabase or
SQLite), re-implement those functions with the same return types; the pages stay unchanged.
AI summaries can be added later as an optional step in `scripts/collect.mjs` – the core does not
depend on any AI service.

## 8. Initial dataset (23 Dec 2026)
The first dataset was assembled by hand from official releases (RBI, MoSPI, PIB) and established
media, and every number links to its source. Items to verify are listed under
*Sources & Settings → Data-quality warnings* (e.g. RBI's Feb/Apr 2025 decisions are compiled
entries; CRR is a last-verified value from Feb 2026; two sources disagree on HUL's Q2 revenue).
The Corporate Recruitment Intelligence Report itself was not found in the project files, so the
recruiter list and the 41.16% / 26.53% / 16.67% distribution come from the build brief.
