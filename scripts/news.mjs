/** Google News headlines, newest first. `when` is a search filter such as "when:4d" or "after:2026-01-01 before:2026-01-08". */
export async function headlines(when) {
  const q = encodeURIComponent(`heimlich ${when}`);
  const res = await fetch(`https://news.google.com/rss/search?q=${q}&hl=tr&gl=TR&ceid=TR:tr`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Google News answered ${res.status}`);
  const xml = await res.text();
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
