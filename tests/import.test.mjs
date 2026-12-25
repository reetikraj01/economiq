import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "economiq-imp-"));
process.env.ECONOMIQ_DATA_DIR = tmp;
const fresh = () => { fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(new URL("../data", import.meta.url).pathname, tmp, { recursive: true }); };
const { importObservations, INBOX_HEADER } = await import("../scripts/import-observations.mjs");
const inbox = (rows) => fs.writeFileSync(path.join(tmp, "inbox/observations.csv"), INBOX_HEADER + "\n" + rows.join("\n") + "\n");
const cpi = () => JSON.parse(fs.readFileSync(path.join(tmp, "inflation/observations.json"), "utf8")).observations.filter((o) => o.indicator_id === "cpi_combined_yoy");

test("appends a new period and fills previous_value", () => {
  fresh();
  inbox(['cpi_combined_yoy,5.92,Dec 2026,2026-12-01,2027-01-12,"MoSPI – CPI press release, Dec 2026",https://www.mospi.gov.in/,provisional,1,']);
  const r = importObservations({ dataDir: tmp });
  assert.equal(r.added.length, 1);
  const last = cpi().at(-1);
  assert.equal(last.value, 5.92);
  assert.equal(last.previous_value, 6.17);
  assert.equal(fs.readFileSync(path.join(tmp, "inbox/observations.csv"), "utf8").trim(), INBOX_HEADER);
});

test("a different value for an existing period becomes a revision; history is kept", () => {
  fresh();
  const n = cpi().length;
  inbox(["cpi_combined_yoy,6.21,Nov 2026,2026-11-01,2027-01-12,MoSPI – CPI release (Nov final),https://www.mospi.gov.in/,final,1,"]);
  const r = importObservations({ dataDir: tmp });
  assert.equal(r.revisions.length, 1);
  const nov = cpi().filter((o) => o.period_start === "2026-11-01");
  assert.equal(nov.length, 2);
  assert.equal(nov[0].value, 6.17);
  assert.equal(nov[1].revision_status, "revision");
  assert.equal(nov[1].previous_value, 6.17);
  assert.equal(cpi().length, n + 1);
});

test("bad rows are rejected and the inbox is NOT cleared", () => {
  fresh();
  inbox(["cpi_combined_yoy,,Dec 2026,2026-12-01,2027-01-12,MoSPI,https://www.mospi.gov.in/,final,1,", "no_such_indicator,1,Dec 2026,2026-12-01,2027-01-12,X,https://x.in/,final,1,"]);
  const r = importObservations({ dataDir: tmp });
  assert.equal(r.rejected.length, 2);
  assert.match(r.rejected[0].reason, /finite number/);
  assert.notEqual(fs.readFileSync(path.join(tmp, "inbox/observations.csv"), "utf8").trim(), INBOX_HEADER);
});
