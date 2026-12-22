const DAY = 86400000;

/** Today's date in Türkiye, as 2026-12-22. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("sv", { timeZone: "Europe/Istanbul" }).format(now);

/** The most days without a case, including the days since the last one. */
export function longestGap(cases, since, now) {
  const marks = [since, ...cases.map((c) => c.date), now].map(Date.parse);
  return Math.max(...marks.slice(1).map((m, i) => Math.round((m - marks[i]) / DAY)));
}

/** The most frequent value; ties go to the one seen last. Words that say nothing are left out. */
export function top(cases, key) {
  const n = new Map();
  for (const c of cases) if (c[key] && c[key] !== "yemek") n.set(c[key], (n.get(c[key]) ?? 0) + 1);
  const best = Math.max(0, ...n.values());
  return cases.map((c) => c[key]).findLast((v) => n.get(v) === best) ?? "?";
}

/** One line per case, without anybody's name. */
export function describe({ city, who, what }) {
  const start = what ? `boğazına ${what} kaçtı` : "biri boğulmak üzereydi";
  const end = who === "kendisi" ? "kendi kendini kurtardı" : `${who ?? "çevredekiler"} kurtardı`;
  return `${city}: ${start}, ${end}`;
}
