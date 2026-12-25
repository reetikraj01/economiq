# Inbox for official figures

Type new official numbers into `observations.csv` (one row per number), commit, and the
daily workflow imports them into the right history file. You can also run
`npm run import:observations` on your computer.

| column | example | rule |
|---|---|---|
| indicator_id | `cpi_combined_yoy` | must exist in `data/indicators/registry.json` |
| value | `5.92` | a plain number – never guess; leave the row out if unknown |
| reference_period | `Dec 2026` | the period the number describes |
| period_start | `2026-12-01` | first day of that period (YYYY-MM-DD) |
| publication_date | `2027-01-12` | the date the source published it |
| source_name | `MoSPI – CPI press release, Dec 2026` | |
| source_url | `https://...` | link to the release |
| observation_status | `provisional` | final, provisional, revised, estimate, projection, target |
| source_tier | `1` | 1 official, 2 research, 3 media |
| notes | | optional |

Example row:

```
cpi_combined_yoy,5.92,Dec 2026,2026-12-01,2027-01-12,MoSPI – CPI press release Dec 2026,https://www.mospi.gov.in/,provisional,1,
```

If a value for the same indicator and period already exists with a different number,
it is stored as a **revision** – the old number stays in the history.
