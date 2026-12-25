#!/usr/bin/env node
// Called by the workflow only when a step failed. It records the failure in
// data/meta/status.json (so the dashboard shows a warning) without touching any
// other data file. `last_successful_collection` is deliberately preserved.
import { readJson, writeJsonAtomic, nowIST } from "./lib/io.mjs";

const runUrl = process.argv[2] || "";
const status = readJson("meta/status.json", {});
const finished = nowIST();
status.last_run = { started: status.last_run?.started || finished, finished, trigger: "scheduled/manual", status: "failed", run_url: runUrl };
status.warnings = [`The update run at ${finished} failed${runUrl ? ` (${runUrl})` : ""}. All data shown is from the last successful run.`];
writeJsonAtomic("meta/status.json", status);
console.log("Recorded failed run in data/meta/status.json");
