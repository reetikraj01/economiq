#!/usr/bin/env node
// Rebuild today's briefing from the news archive (also done automatically by collect.mjs).
import { readJson, writeJsonAtomic, log } from "./lib/io.mjs";
import { buildBriefing } from "./lib/briefing.mjs";

const now = process.env.ECONOMIQ_NOW ? new Date(process.env.ECONOMIQ_NOW) : new Date();
const companies = readJson("companies/companies.json").companies;
const recruiterIds = new Set(companies.filter((c) => c.recruitment?.status === "documented_2023_25").map((c) => c.id));
const b = buildBriefing(readJson("news/articles.json").articles, { now, recruiterIds });
writeJsonAtomic(`daily-briefings/${b.briefing_date}.json`, b);
writeJsonAtomic("daily-briefings/latest.json", b);
log("briefing written", { date: b.briefing_date, items: b.items.length, window_days: b.window_days });
