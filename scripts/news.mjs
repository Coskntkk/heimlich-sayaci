import { setTimeout as sleep } from "node:timers/promises";

/** Google sometimes turns GitHub's shared servers away (429) or does not answer: wait and ask again. */
async function ask(url, waits) {
  for (const wait of [...waits, null]) {
    let problem;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.ok) return await res.text();
      problem = new Error(`Google News answered ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw Object.assign(problem, { final: true });
    } catch (err) {
      problem = err;
    }
    if (problem.final || wait === null) throw problem;
    console.log(`${problem.message}, trying again in ${wait / 1000} s`);
    await sleep(wait);
  }
}

/** Google News headlines, newest first. `when` is a search filter such as "when:4d" or "after:2026-01-01 before:2026-01-08". */
export async function headlines(when, waits = [20000, 60000]) {
  const q = encodeURIComponent(`heimlich ${when}`);
  const xml = await ask(`https://news.google.com/rss/search?q=${q}&hl=tr&gl=TR&ceid=TR:tr`, waits);
  if (!xml.includes("<rss")) throw new Error("Google News did not send a feed");
  const text = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
  const day = new Intl.DateTimeFormat("sv", { timeZone: "Europe/Istanbul" });
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const get = (tag) => text(item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    const source = get("source").slice(0, 60);
    const url = get("link");
    const at = Date.parse(get("pubDate"));
    if (!url.startsWith("https://news.google.com/") || Number.isNaN(at)) return [];
    const title = get("title");
    return [{ title: source && title.endsWith(` - ${source}`) ? title.slice(0, -source.length - 3) : title, source, url, date: day.format(at) }];
  });
}
