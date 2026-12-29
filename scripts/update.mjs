// Reads the news and adds new cases to data/cases.json. Run by .github/workflows/update.yml; by hand: node scripts/update.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { merge } from "./cases.mjs";
import { headlines } from "./news.mjs";

/** Old rescues that a paper published again as if they were new. Links as Google News gives them. */
const OLD_STORIES = new Set([
  // Yayladağı, Hatay: happened on 2026-11-13, published again on 2026-12-27
  "https://news.google.com/rss/articles/CBMiiwFBVV95cUxOc2ZuR0NGT3gyUHN1YnJmT0FsU1RwUW9YYkc1ZGdvYmNtU2FkLWkxUk1PM2dMeHFaSHFkaUNILU9pa3Ztck1FVkQyeEhCSm9zZnVtRGVEUVBRNHRFZGFCbUpSMnNqWVg2NTVyTXFNMWdYSWNwVkMxQ2JsOTlrVGMyaVlMczRvV0xjNkFF?oc=5",
]);

const file = new URL("../data/cases.json", import.meta.url);
const data = JSON.parse(readFileSync(file, "utf8"));
const items = new Map();
for (const q of ["when:7d", "manevrası when:7d", "kurtardı when:7d"]) for (const h of await headlines(q)) if (h.date >= data.since && !OLD_STORIES.has(h.url)) items.set(h.url, h);
if (!items.size) throw new Error("No headlines at all in 7 days: the feed has probably changed");

const cases = merge(data.cases, [...items.values()]);
const added = cases.length - data.cases.length;
if (added > 12) throw new Error(`${added} new cases at once looks wrong, nothing saved`);
const next = { ...data, cases };
if (JSON.stringify(next) !== JSON.stringify(data)) {
  writeFileSync(file, `{\n  "since": ${JSON.stringify(next.since)},\n  "cases": [\n${cases.map((c) => "    " + JSON.stringify(c)).join(",\n")}\n  ]\n}\n`);
}
console.log(`${items.size} headlines, ${added} new cases, ${cases.length} in total`);
